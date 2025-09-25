
export enum JobStatus {
  Pending = 'pending',
  Processing = 'processing',
  Success = 'success',
  Failed = 'failed',
}

export enum InputType {
  Text = 'text',
  Image = 'image',
}

export enum Model {
  Veo2 = 'veo-2.0-generate-001',
}

export enum AspectRatio {
  Square = '1:1',
  Portrait = '9:16',
  Landscape = '16:9',
  Portrait43 = '3:4',
  Landscape43 = '4:3',
}

export interface Job {
  id: string;
  prompt: string;
  inputType: InputType;
  model: Model;
  aspectRatio: AspectRatio;
  outputCount: number;
  status: JobStatus;
  progressMessage: string;
  imageFile?: File;
  imageBase64?: string;
  resultUrl?: string;
  error?: string;
}
