
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { FileText, Upload, Trash2, Eye, CheckCircle } from 'lucide-react';

const DocumentUpload: React.FC = () => {
  const { toast } = useToast();
  const [documentName, setDocumentName] = useState('');
  const [documentType, setDocumentType] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([
    {
      id: '1',
      name: 'Blood Test Results.pdf',
      type: 'Lab Test',
      date: '2023-05-15',
      size: '1.2 MB'
    },
    {
      id: '2',
      name: 'Vaccination Record.pdf',
      type: 'Records',
      date: '2023-04-10',
      size: '0.7 MB'
    },
    {
      id: '3',
      name: 'Medical History Summary.pdf',
      type: 'Records',
      date: '2023-03-22',
      size: '2.5 MB'
    }
  ]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      if (!documentName) {
        setDocumentName(selectedFile.name.split('.')[0]);
      }
    }
  };

  const handleUpload = () => {
    if (!file || !documentName || !documentType) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields and select a file.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    
    // Simulate upload process
    setTimeout(() => {
      const newFile = {
        id: Date.now().toString(),
        name: documentName + '.' + file.name.split('.').pop(),
        type: documentType,
        date: new Date().toISOString().split('T')[0],
        size: (file.size / (1024 * 1024)).toFixed(1) + ' MB'
      };
      
      setUploadedFiles([newFile, ...uploadedFiles]);
      setFile(null);
      setDocumentName('');
      setDocumentType('');
      setIsUploading(false);
      
      toast({
        title: "Document uploaded",
        description: "Your document has been uploaded successfully.",
      });
    }, 1500);
  };

  const handleDelete = (id: string) => {
    // In a real app, this would call an API to delete the file
    setUploadedFiles(uploadedFiles.filter(file => file.id !== id));
    toast({
      title: "Document deleted",
      description: "The document has been removed.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
        <p className="text-muted-foreground">Upload and manage your medical documents</p>
      </div>

      <Card className="forecura-card">
        <CardHeader>
          <CardTitle>Upload Document</CardTitle>
          <CardDescription>Add new medical documents to your record</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="documentName">Document Name</Label>
                <Input
                  id="documentName"
                  placeholder="Enter document name"
                  value={documentName}
                  onChange={(e) => setDocumentName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="documentType">Document Type</Label>
                <Select value={documentType} onValueChange={setDocumentType}>
                  <SelectTrigger id="documentType">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Lab Test">Lab Test</SelectItem>
                    <SelectItem value="Medical Report">Medical Report</SelectItem>
                    <SelectItem value="Prescription">Prescription</SelectItem>
                    <SelectItem value="Records">Medical Records</SelectItem>
                    <SelectItem value="Insurance">Insurance Document</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="file">Upload File (PDF only)</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="file"
                  id="file"
                  className="hidden"
                  accept=".pdf"
                  onChange={handleFileChange}
                />
                <label htmlFor="file" className="cursor-pointer">
                  {file ? (
                    <div className="flex items-center justify-center flex-col">
                      <CheckCircle className="h-8 w-8 text-green-500 mb-2" />
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center flex-col">
                      <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                      <p className="font-medium">Click to upload or drag and drop</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        PDF (max. 10MB)
                      </p>
                    </div>
                  )}
                </label>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end border-t pt-4">
          <Button 
            onClick={handleUpload} 
            disabled={isUploading || !file}
            className="flex items-center gap-2"
          >
            {isUploading ? (
              <>Uploading...</>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Upload Document
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      <Card className="forecura-card">
        <CardHeader>
          <CardTitle>Your Documents</CardTitle>
          <CardDescription>Manage your uploaded documents</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <div className="grid grid-cols-5 bg-muted/50 p-3 text-sm font-medium">
              <div className="col-span-2">Name</div>
              <div>Type</div>
              <div>Date</div>
              <div>Actions</div>
            </div>
            <div className="divide-y">
              {uploadedFiles.map((doc) => (
                <div key={doc.id} className="grid grid-cols-5 p-3 text-sm">
                  <div className="col-span-2 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-forecura-blue-400" />
                    <span>{doc.name}</span>
                  </div>
                  <div className="flex items-center">{doc.type}</div>
                  <div className="flex items-center">{doc.date}</div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" title="View">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      title="Delete"
                      onClick={() => handleDelete(doc.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DocumentUpload;
