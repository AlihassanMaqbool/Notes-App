import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Plus, Folder, Star, Trash2, LogOut, Menu, X, 
  FileText, Clock, Bookmark, Filter, Loader2, ChevronDown,
  Calendar, SortAsc, SortDesc
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { notes, folders } from '@/lib/supabase/client';
import type { Note, Folder as FolderType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import gsap from 'gsap';

const Home: React.FC = () => {
  const [notesList, setNotesList] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [foldersList, setFoldersList] = useState<FolderType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [showFavorites, setShowFavorites] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const sidebarRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  // Fetch notes
  const fetchNotes = useCallback(async () => {
    if (!user?.id) return;
    
    setLoading(true);
    const { data, error } = await notes.getAll(user.id);
    
    if (error) {
      toast({
        title: 'Error fetching notes',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setNotesList(data || []);
      setFilteredNotes(data || []);
    }
    setLoading(false);
  }, [user, toast]);

  // Fetch folders
  const fetchFolders = useCallback(async () => {
    if (!user?.id) return;
    
    const { data, error } = await folders.getAll(user.id);
    
    if (!error) {
      setFoldersList(data || []);
    }
  }, [user]);

  useEffect(() => {
    fetchNotes();
    fetchFolders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter and sort notes based on search, folder, favorites, date, and sort options
  useEffect(() => {
    let filtered = [...notesList];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (note) =>
          note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          note.content.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply folder filter
    if (selectedFolder) {
      filtered = filtered.filter((note) => note.folder_id === selectedFolder);
    }

    // Apply favorites filter
    if (showFavorites) {
      filtered = filtered.filter((note) => note.is_favorite);
    }

    // Apply date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filtered = filtered.filter((note) => {
        const noteDate = new Date(note.updated_at);
        const noteDay = new Date(noteDate.getFullYear(), noteDate.getMonth(), noteDate.getDate());
        
        switch (dateFilter) {
          case 'today':
            return noteDay.getTime() === today.getTime();
          case 'week':
            const weekAgo = new Date(today);
            weekAgo.setDate(today.getDate() - 7);
            return noteDay >= weekAgo;
          case 'month':
            const monthAgo = new Date(today);
            monthAgo.setMonth(today.getMonth() - 1);
            return noteDay >= monthAgo;
          default:
            return true;
        }
      });
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        case 'oldest':
          return new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });

    setFilteredNotes(filtered);
  }, [searchQuery, selectedFolder, showFavorites, notesList, sortBy, dateFilter]);

  // Sidebar animation
  useEffect(() => {
    if (!sidebarRef.current) return;

    gsap.to(sidebarRef.current, {
      x: sidebarOpen ? 0 : -280,
      duration: 0.5,
      ease: 'power3.out',
    });
  }, [sidebarOpen]);

  const handleCreateNote = async () => {
    if (!user?.id) return;

    const newNote = {
      title: 'Untitled Note',
      content: '',
      user_id: user.id,
      folder_id: selectedFolder || undefined,
    };

    const { data, error } = await notes.create(newNote);

    if (error) {
      toast({
        title: 'Error creating note',
        description: error.message,
        variant: 'destructive',
      });
    } else if (data) {
      navigate(`/editor/${data.id}`);
    }
  };

  const handleCreateFolder = async () => {
    if (!user?.id || !newFolderName.trim()) return;

    const newFolder = {
      name: newFolderName.trim(),
      user_id: user.id,
    };

    const { data, error } = await folders.create(newFolder);

    if (error) {
      toast({
        title: 'Error creating folder',
        description: error.message,
        variant: 'destructive',
      });
    } else if (data) {
      setNewFolderName('');
      setShowCreateFolder(false);
      fetchFolders();
      toast({
        title: 'Folder created',
        description: `${newFolderName} has been created.`,
      });
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!user?.id) return;

    setDeletingId(noteId);
    const { error } = await notes.delete(noteId, user.id);

    if (error) {
      toast({
        title: 'Error deleting note',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Note deleted',
        description: 'The note has been moved to trash',
        variant: 'default',
      });
      fetchNotes();
    }
    setDeletingId(null);
  };

  const handleToggleFavorite = async (note: Note) => {
    if (!user?.id) return;

    const { error } = await notes.update(note.id, user.id, {
      is_favorite: !note.is_favorite,
    });

    if (error) {
      toast({
        title: 'Error updating note',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      fetchNotes();
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      if (hours === 0) {
        const minutes = Math.floor(diff / (1000 * 60));
        return minutes === 0 ? 'Just now' : `${minutes}m ago`;
      }
      return `${hours}h ago`;
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days} days ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const getNoteSnippet = (content: string) => {
    // Convert markdown to plain text by removing markdown syntax
    const plainText = content
      .replace(/#{1,6}\s*/g, '') // Remove headers
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
      .replace(/\*(.*?)\*/g, '$1') // Remove italic
      .replace(/`{1,3}(.*?)`{1,3}/g, '$1') // Remove code
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // Remove links, keep text
      .replace(/!\[([^\]]+)\]\([^\)]+\)/g, '$1') // Remove images, keep alt text
      .replace(/^\s*[-*+]\s+/gm, '') // Remove list markers
      .replace(/^\s*\d+\.\s+/gm, '') // Remove numbered list markers
      .replace(/> /g, '') // Remove blockquotes
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .trim();

    return plainText.length > 150 ? plainText.substring(0, 150) + '...' : plainText;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex">
      {/* Sidebar */}
      <motion.div
        ref={sidebarRef}
        initial={{ x: -280 }}
        animate={{ x: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="fixed lg:relative h-full w-72 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 z-40 flex flex-col"
      >
        {/* Sidebar Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D6FF53] to-[#5B4FFF] flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900">Notes</span>
            </div>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-100/80 border-0 rounded-xl text-sm focus:ring-2 focus:ring-[#D6FF53] transition-all"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-4 mb-4">
          <Button
            onClick={handleCreateNote}
            className="w-full py-3 bg-gradient-to-r from-[#D6FF53] to-[#5B4FFF] text-gray-900 font-semibold rounded-xl hover:opacity-90 transition-all duration-300 flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Note
          </Button>
        </div>

        {/* Navigation */}
        <div className="flex-1 px-4 space-y-1 overflow-y-auto">
          {/* All Notes */}
          <button
            onClick={() => {
              setSelectedFolder(null);
              setShowFavorites(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              !selectedFolder && !showFavorites
                ? 'bg-gray-900 text-white'
                : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span className="font-medium">All Notes</span>
            <span className="ml-auto text-xs opacity-60">{notesList.length}</span>
          </button>

          {/* Favorites */}
          <button
            onClick={() => {
              setShowFavorites(true);
              setSelectedFolder(null);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              showFavorites
                ? 'bg-gray-900 text-white'
                : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <Star className="w-5 h-5" />
            <span className="font-medium">Favorites</span>
          </button>

          {/* Folders */}
          <div className="pt-4">
            <div className="flex items-center justify-between px-4 mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Folders
              </span>
              <button 
                onClick={() => setShowCreateFolder(!showCreateFolder)}
                className="p-1 rounded hover:bg-gray-100"
              >
                <Plus className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            
            {/* Create Folder Input */}
            {showCreateFolder && (
              <div className="px-4 mb-2">
                <div className="flex gap-2">
                  <Input
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Folder name"
                    className="text-sm h-8"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleCreateFolder();
                      } else if (e.key === 'Escape') {
                        setShowCreateFolder(false);
                        setNewFolderName('');
                      }
                    }}
                    autoFocus
                  />
                  <Button
                    onClick={handleCreateFolder}
                    size="sm"
                    className="h-8 px-3"
                    disabled={!newFolderName.trim()}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            )}
            
            {foldersList.map((folder) => (
              <button
                key={folder.id}
                onClick={() => {
                  setSelectedFolder(folder.id);
                  setShowFavorites(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                  selectedFolder === folder.id
                    ? 'bg-gray-900 text-white'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <Folder className="w-5 h-5" />
                <span className="font-medium truncate">{folder.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* User Profile */}
        <div className="p-4 border-t border-gray-100 mt-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#D6FF53] to-[#5B4FFF] flex items-center justify-center text-white font-semibold">
              {user?.email?.[0].toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.email}
              </p>
              <p className="text-xs text-gray-500">Pro Member</p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="w-full justify-start gap-2 text-gray-600 hover:text-red-600 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </motion.div>

      {/* Mobile Sidebar Overlay */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="fixed lg:hidden top-4 left-4 z-50 p-3 bg-white rounded-xl shadow-lg"
        >
          <Menu className="w-5 h-5 text-gray-700" />
        </button>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:ml-0">
        {/* Header */}
        <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-200/50 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {showFavorites ? 'Favorites' : selectedFolder ? foldersList.find(f => f.id === selectedFolder)?.name : 'All Notes'}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    <Filter className="w-4 h-4" />
                    Filter
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Sort By</DropdownMenuLabel>
                  <DropdownMenuItem 
                    onClick={() => setSortBy('newest')}
                    className={sortBy === 'newest' ? 'bg-gray-100' : ''}
                  >
                    <SortDesc className="w-4 h-4 mr-2" />
                    Newest First
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setSortBy('oldest')}
                    className={sortBy === 'oldest' ? 'bg-gray-100' : ''}
                  >
                    <SortAsc className="w-4 h-4 mr-2" />
                    Oldest First
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setSortBy('title')}
                    className={sortBy === 'title' ? 'bg-gray-100' : ''}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Title (A-Z)
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuLabel>Filter by Date</DropdownMenuLabel>
                  <DropdownMenuItem 
                    onClick={() => setDateFilter('all')}
                    className={dateFilter === 'all' ? 'bg-gray-100' : ''}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    All Time
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setDateFilter('today')}
                    className={dateFilter === 'today' ? 'bg-gray-100' : ''}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Today
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setDateFilter('week')}
                    className={dateFilter === 'week' ? 'bg-gray-100' : ''}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    This Week
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setDateFilter('month')}
                    className={dateFilter === 'month' ? 'bg-gray-100' : ''}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    This Month
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Notes Grid */}
        <div className="flex-1 p-6 overflow-y-auto" ref={cardsRef}>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="h-48 bg-gray-100 rounded-2xl animate-pulse"
                />
              ))}
            </div>
          ) : filteredNotes.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-96"
            >
              <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mb-6">
                <FileText className="w-12 h-12 text-gray-300" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {searchQuery || selectedFolder || showFavorites ? 'No notes found' : 'No notes yet'}
              </h3>
              <p className="text-gray-500 text-center max-w-md mb-6">
                {searchQuery || selectedFolder || showFavorites
                  ? 'Try adjusting your search or filter criteria'
                  : 'Create your first note to start organizing your thoughts'}
              </p>
              {!(searchQuery || selectedFolder || showFavorites) && (
                <Button
                  onClick={handleCreateNote}
                  className="bg-gradient-to-r from-[#D6FF53] to-[#5B4FFF] text-gray-900 font-semibold rounded-xl hover:opacity-90 transition-all"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Note
                </Button>
              )}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <AnimatePresence mode="popLayout">
                {filteredNotes.map((note, index) => (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ 
                      delay: index * 0.05,
                      duration: 0.3,
                      ease: [0.16, 1, 0.3, 1]
                    }}
                    layout
                    whileHover={{ 
                      scale: 1.02, 
                      y: -4,
                      transition: { duration: 0.2 }
                    }}
                    onClick={() => navigate(`/editor/${note.id}`)}
                    className="group relative bg-white rounded-2xl p-5 shadow-sm hover:shadow-xl transition-shadow duration-300 cursor-pointer border border-gray-100"
                  >
                    {/* Actions */}
                    <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(note);
                        }}
                        className={`p-2 rounded-lg transition-colors ${
                          note.is_favorite 
                            ? 'text-yellow-500 hover:text-yellow-600' 
                            : 'text-gray-400 hover:text-yellow-500'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${note.is_favorite ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNote(note.id);
                        }}
                        disabled={deletingId === note.id}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        {deletingId === note.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Content */}
                    <h3 className="font-semibold text-gray-900 mb-2 pr-16 line-clamp-1">
                      {note.title || 'Untitled'}
                    </h3>
                    <p className="text-gray-500 text-sm mb-4 line-clamp-3">
                      {getNoteSnippet(note.content) || 'No content'}
                    </p>

                    {/* Footer */}
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatDate(note.updated_at)}</span>
                      </div>
                      {note.folder_id && (
                        <div className="flex items-center gap-1">
                          <Bookmark className="w-3 h-3" />
                          <span className="truncate max-w-[80px]">
                            {foldersList.find(f => f.id === note.folder_id)?.name || 'Folder'}
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
