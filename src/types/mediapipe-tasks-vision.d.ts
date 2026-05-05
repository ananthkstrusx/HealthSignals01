declare module '@mediapipe/tasks-vision' {
  export class FilesetResolver {
    static forVisionTasks(wasmPath: string): Promise<any>;
  }
  export class ImageSegmenter {
    static createFromOptions(resolver: any, options: any): Promise<ImageSegmenter>;
    segmentForVideo(video: HTMLVideoElement, timestamp: number, callback: (result: any) => void): void;
    close(): void;
  }
}
