
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UploadCloud, X } from 'lucide-react';

interface ImageUploadTabProps {
  imagePreview: string | null;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: () => void;
}

export function ImageUploadTab({ imagePreview, onImageUpload, onRemoveImage }: ImageUploadTabProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-4">
      <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-900">
        <div className="mb-2 text-sm font-medium">ECG Image Upload (Real Patient Data)</div>
        
        <div className="flex flex-col items-center justify-center">
          <div 
            onClick={handleClick}
            className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {imagePreview ? (
              <div className="relative w-full h-full">
                <img 
                  src={imagePreview} 
                  alt="ECG Preview" 
                  className="w-full h-full object-contain rounded-lg"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onRemoveImage();
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <UploadCloud className="w-10 h-10 mb-3 text-gray-400" />
                <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  PNG, JPG, JPEG or PDF (MAX. 10MB)
                </p>
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            id="ecg-image-upload"
            type="file"
            className="hidden"
            onChange={onImageUpload}
            accept="image/png, image/jpeg, image/jpg, application/pdf"
          />
        </div>
      </div>

      <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
        <p className="text-sm text-blue-700">
          <strong>Real Patient Data:</strong> Upload actual ECG images for comprehensive AI analysis. 
          All uploads are encrypted and comply with medical data privacy standards.
        </p>
      </div>
    </div>
  );
}
