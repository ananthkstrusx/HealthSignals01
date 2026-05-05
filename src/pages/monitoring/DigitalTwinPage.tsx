import { Box } from "lucide-react";
import { DigitalTwinVisualization } from "./components/DigitalTwinVisualization";

const DigitalTwinPage = () => {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Box className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Digital Twin</h1>
          <p className="text-muted-foreground">
            Patient-specific physiological state modeling and risk predictions
          </p>
        </div>
      </div>
      <DigitalTwinVisualization />
    </div>
  );
};

export default DigitalTwinPage;
