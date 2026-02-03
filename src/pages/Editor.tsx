import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Save, Loader2, Eye, Edit
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { notes, folders } from '@/lib/supabase/client';
import type { Note, Folder } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import MDEditor from '@uiw/react-md-editor';
import gsap from 'gsap';

const Editor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [foldersList, setFoldersList] = useState<Folder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState<'edit' | 'live' | 'preview'>('edit');
  
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  // Fetch note
  const fetchNote = useCallback(async () => {
    if (!user?.id || !id) return;

    setLoading(true);
    const { data, error } = await notes.getById(id, user.id);

    if (error) {
      toast({
        title: 'Error fetching note',
        description: error.message,
        variant: 'destructive',
      });
      navigate('/');
    } else if (data) {
      setNote(data);
      setTitle(data.title);
      setContent(data.content);
      setSelectedFolder(data.folder_id || null);
      setLastSaved(new Date(data.updated_at));
    }
    setLoading(false);
  }, [user, id, navigate, toast]);

  // Fetch folders
  const fetchFolders = useCallback(async () => {
    if (!user?.id) return;
    const { data, error } = await folders.getAll(user.id);
    if (!error) {
      setFoldersList(data || []);
    }
  }, [user]);

  useEffect(() => {
    fetchNote();
    fetchFolders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save
  const handleSave = useCallback(async () => {
    if (!user?.id || !id || !note) return;

    setSaving(true);
    const { error } = await notes.update(id, user.id, {
      title,
      content,
    });

    if (error) {
      toast({
        title: 'Error saving note',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setLastSaved(new Date());
      // Update the note state with the new data
      setNote(prev => prev ? { ...prev, title, content, updated_at: new Date().toISOString() } : null);
    }
    setSaving(false);
  }, [user, id, note, title, content, toast]);

  const handleChangeFolder = useCallback(async (folderId: string | null) => {
    if (!user?.id || !id || !note) return;

    setSelectedFolder(folderId);

    const { error } = await notes.update(id, user.id, {
      folder_id: folderId || undefined,
    });

    if (error) {
      toast({
        title: 'Error updating folder',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setNote((prev) => (prev ? { ...prev, folder_id: folderId || undefined } : prev));
      toast({
        title: 'Folder updated',
        description: folderId ? 'Note moved to folder' : 'Folder removed',
      });
    }
  }, [user, id, note, toast]);

  // Debounced save
  useEffect(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    if (note && (title !== note.title || content !== note.content)) {
      saveTimeoutRef.current = setTimeout(() => {
        handleSave();
      }, 2000);
    }

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [title, content, note, handleSave]);

  // Toolbar animation
  useEffect(() => {
    if (!toolbarRef.current) return;

    gsap.fromTo(
      toolbarRef.current,
      { opacity: 0, y: -10 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', delay: 0.3 }
    );
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-[#5B4FFF] animate-spin" />
          <p className="text-gray-500 text-sm">Loading note...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-gray-200/50 px-6 py-4"
      >
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="rounded-xl hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </Button>
            <div className="h-8 w-px bg-gray-200" />
            <Input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note Title"
              className="text-2xl font-bold border-0 bg-transparent focus:ring-0 p-0 w-80 text-gray-900 placeholder:text-gray-400"
            />
            <div className="ml-2">
              <Select
                value={selectedFolder ?? 'none'}
                onValueChange={(val) => handleChangeFolder(val === 'none' ? null : val)}
              >
                <SelectTrigger size="sm" className="w-48">
                  <SelectValue placeholder="No Folder" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Folder</SelectItem>
                  {foldersList.map((f) => (
                    <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {saving && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 text-sm text-gray-500"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </motion.div>
            )}
            {!saving && lastSaved && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm text-gray-400"
              >
                Saved {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </motion.span>
            )}
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-gradient-to-r from-[#D6FF53] to-[#5B4FFF] text-gray-900 font-semibold rounded-xl hover:opacity-90 transition-all gap-2"
            >
              <Save className="w-4 h-4" />
              Save
            </Button>
            <Button
              onClick={() => setPreviewMode(previewMode === 'edit' ? 'preview' : 'edit')}
              variant="outline"
              className="rounded-xl gap-2"
            >
              {previewMode === 'edit' ? <Eye className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
              {previewMode === 'edit' ? 'Preview' : 'Edit'}
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Editor Content */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-2xl shadow-sm border border-gray-200/50 overflow-hidden"
        >
          <MDEditor
            value={content}
            onChange={(value) => setContent(value || '')}
            preview={previewMode}
            hideToolbar={false}
            visibleDragbar={false}
            data-color-mode="light"
            textareaProps={{
              placeholder: "Start writing your thoughts... (Markdown supported)",
            }}
            height={500}
          />
        </motion.div>
      </div>

      {/* Markdown Editor Styles */}
      <style>{`
        .w-md-editor {
          box-shadow: none !important;
          border: none !important;
        }
        .w-md-editor-text-pre,
        .w-md-editor-text-pre .w-md-editor-text {
          font-size: 16px !important;
          line-height: 1.75 !important;
        }
        .w-md-editor-text-pre {
          min-height: 500px !important;
        }
        .w-md-editor-bar {
          border-bottom: 1px solid #e5e7eb !important;
        }
        .w-md-editor-bar svg {
          width: 16px !important;
          height: 16px !important;
        }
        .w-md-editor-text {
          padding: 1rem !important;
        }
        .w-md-editor-preview {
          padding: 1rem !important;
          background: white !important;
        }
      `}</style>
    </div>
  );
};

export default Editor;
