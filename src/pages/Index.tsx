
import React, { memo } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import LoginForm from '@/components/auth/LoginForm';
import { Button } from '@/components/ui/button';
import { Shield, FileCheck, Users, Brain } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { BrandLogo } from "@/components/layout/BrandLogo";

const Index = () => {
  const { isAuthenticated } = useAuth();

  // If authenticated, redirect to dashboard
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-white to-united-blue-muted">
      <div className="flex-grow">
        <div className="container mx-auto px-6 py-8 md:py-16">
          <header className="flex items-center justify-between mb-12">
            <div className="flex items-center">
              <BrandLogo className="h-12 w-auto mr-3" alt="Forecura Logo" />
              <span className="text-2xl font-bold text-united-blue">Forecura Health</span>
            </div>
          </header>
          <div className="grid md:grid-cols-2 gap-8 items-center mt-12">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-united-navy leading-tight">
                Your Health Data. Your Control. <span className="text-united-blue">Intelligent by Design.</span>
              </h1>
              <p className="mt-4 text-lg text-gray-600">
                Forecura delivers a secure health data foundation powered by governed AI and Digital Twin intelligence, enabling deep insight into health patterns without removing human decision authority.
              </p>
              <div className="mt-8 space-y-4">
                <div className="flex gap-3">
                  <Brain className="h-5 w-5 text-united-gold flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    AI analyzes multimodal health data to surface trends, variability, and signals clearly labeled and clinically bounded.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Shield className="h-5 w-5 text-united-gold flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    Enterprise grade encryption and access controls protect all data.
                  </p>
                </div>
                <div className="flex gap-3">
                  <FileCheck className="h-5 w-5 text-united-gold flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    You decide when AI can analyze your data and who can view the results.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Users className="h-5 w-5 text-united-gold flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    Share structured summaries and AI derived insights with your medical team.
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-lg p-6 md:p-8">
              <LoginForm />
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Index;
