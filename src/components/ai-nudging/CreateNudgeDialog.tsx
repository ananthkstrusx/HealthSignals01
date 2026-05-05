
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Brain } from 'lucide-react';
import FoggModelConfigurator from './FoggModelConfigurator';
import CreateNudgeBasicForm from './components/CreateNudgeBasicForm';
import { useCreateNudgeLogic } from './components/useCreateNudgeLogic';

interface CreateNudgeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNudgeCreated: () => void;
}

const CreateNudgeDialog: React.FC<CreateNudgeDialogProps> = ({
  open,
  onOpenChange,
  onNudgeCreated
}) => {
  const {
    form,
    users,
    foggConfig,
    setFoggConfig,
    activeTab,
    setActiveTab,
    watchedValues,
    onSubmit,
  } = useCreateNudgeLogic(open, onOpenChange, onNudgeCreated);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Create Behavioral Nudge with Fogg Model
          </DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Basic Details</TabsTrigger>
            <TabsTrigger value="fogg">Fogg Model Configuration</TabsTrigger>
          </TabsList>
          
          <TabsContent value="basic" className="space-y-4">
            <Form {...form}>
              <CreateNudgeBasicForm
                users={users}
                onCancel={() => onOpenChange(false)}
                onNextTab={() => setActiveTab('fogg')}
                onSubmit={onSubmit}
              />
            </Form>
          </TabsContent>

          <TabsContent value="fogg" className="space-y-4">
            <FoggModelConfigurator
              onConfigChange={setFoggConfig}
              actionComplexity={watchedValues.action_complexity}
              nudgeType={watchedValues.nudge_type}
            />
            
            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setActiveTab('basic')}>
                Back to Basic Details
              </Button>
              <Button type="button" onClick={() => setActiveTab('basic')}>
                Apply Configuration
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default CreateNudgeDialog;
