
import { z } from "zod";

export const formSchema = z.object({
  imageFile: z.instanceof(File, { message: "Please select an image file" }),
  imageType: z.enum(["x-ray", "ct", "mri", "ultrasound", "other"], { required_error: "Please select an image type" }),
  bodyPart: z.string().min(2, { message: "Please enter a body part" }),
  aiModel: z.string().default("TorchXRayVision"),
});

export type FormValues = z.infer<typeof formSchema>;
