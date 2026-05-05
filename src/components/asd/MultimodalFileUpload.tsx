import React, { useState } from 'react';
import { Upload, X, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useDropzone } from 'react-dropzone';

interface MultimodalFileUploadProps {
  onFileUpload: (files: { audio?: File; video?: File; gaze?: File }) => void;
  language: string;
  allowedTypes: ('audio' | 'video' | 'gaze')[];
}

export function MultimodalFileUpload({ onFileUpload, language, allowedTypes }: MultimodalFileUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<{ audio?: File; video?: File; gaze?: File }>({});
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});

  const getFileTypeConfig = (type: 'audio' | 'video' | 'gaze') => {
    const configs = {
      audio: {
        accept: { 'audio/*': ['.mp3', '.wav', '.m4a', '.webm'] },
        maxSize: 50 * 1024 * 1024, // 50MB
        icon: Upload,
        label: 'Audio File'
      },
      video: {
        accept: { 'video/*': ['.mp4', '.webm', '.mov'] },
        maxSize: 100 * 1024 * 1024, // 100MB
        icon: Upload,
        label: 'Video File'
      },
      gaze: {
        accept: { 'application/json': ['.json'], 'text/csv': ['.csv'] },
        maxSize: 10 * 1024 * 1024, // 10MB
        icon: Upload,
        label: 'Gaze Tracking Data'
      }
    };
    return configs[type];
  };

  const handleFileDrop = (type: 'audio' | 'video' | 'gaze', acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    const config = getFileTypeConfig(type);

    if (file.size > config.maxSize) {
      console.error(`File too large. Max size: ${config.maxSize / (1024 * 1024)}MB`);
      return;
    }

    // Simulate upload progress
    setUploadProgress(prev => ({ ...prev, [type]: 0 }));
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        const current = prev[type] || 0;
        if (current >= 100) {
          clearInterval(interval);
          return prev;
        }
        return { ...prev, [type]: current + 10 };
      });
    }, 100);

    setTimeout(() => {
      setUploadedFiles(prev => {
        const updated = { ...prev, [type]: file };
        onFileUpload(updated);
        return updated;
      });
    }, 1200);
  };

  const removeFile = (type: 'audio' | 'video' | 'gaze') => {
    setUploadedFiles(prev => {
      const updated = { ...prev };
      delete updated[type];
      onFileUpload(updated);
      return updated;
    });
    setUploadProgress(prev => {
      const updated = { ...prev };
      delete updated[type];
      return updated;
    });
  };

  const FileUploadSection = ({ type }: { type: 'audio' | 'video' | 'gaze' }) => {
    const config = getFileTypeConfig(type);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      accept: config.accept,
      maxSize: config.maxSize,
      multiple: false,
      onDrop: (files) => handleFileDrop(type, files)
    });

    const file = uploadedFiles[type];
    const progress = uploadProgress[type];

    return (
      <div className="space-y-2">
        <h4 className="text-sm font-medium">{config.label}</h4>
        {!file ? (
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {isDragActive ? 'Drop file here' : 'Drag & drop or click to upload'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Max size: {config.maxSize / (1024 * 1024)}MB
            </p>
          </div>
        ) : (
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 flex-1">
                {progress !== undefined && progress < 100 ? (
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>{file.name}</span>
                      <span className="text-muted-foreground">{progress}%</span>
                    </div>
                    <Progress value={progress} />
                  </div>
                ) : (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                    <span className="text-sm truncate">{file.name}</span>
                  </>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeFile(type)}
                className="shrink-0 ml-2"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {allowedTypes.map((type) => (
        <FileUploadSection key={type} type={type} />
      ))}
    </div>
  );
}
