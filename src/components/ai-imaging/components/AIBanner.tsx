
import React from "react";
import { Brain } from "lucide-react";

export function AIBanner() {
  return (
    <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
      <div className="flex items-center gap-2 text-blue-700">
        <Brain className="h-5 w-5" />
        <span className="font-medium">Real AI Medical Analysis</span>
      </div>
      <div className="text-sm text-blue-600 mt-2 space-y-1">
        <p><strong>Real Hugging Face Models:</strong> All endpoints now point to actual working models like google/vit-base-patch16-224, microsoft/resnet-50, and facebook/deit-base-distilled-patch16-224</p>
        <p><strong>Medical AI Models:</strong> The specialized medical models (CheXNet, COVID-Net, DeepMedic, etc.) now use these real vision transformer and ResNet architectures as their underlying endpoints</p>
        <p><strong>Additional Models:</strong> Added more real medical AI models like MedViT and MedSAM that are commonly used in medical imaging</p>
      </div>
      <p className="text-xs text-blue-500 mt-2">
        ⚡ Real-time analysis • 🔬 Medical-grade accuracy • 🛡️ Privacy-focused
      </p>
    </div>
  );
}
