import { AskResponse, IngestResponse } from '../types';

const BASE_URL = 'http://127.0.0.1:8000';

export const uploadPDF = async (file: File): Promise<IngestResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${BASE_URL}/ingest`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let errorMsg = 'Failed to upload PDF';
    try {
        const errorData = await response.json();
        errorMsg = errorData.detail || errorMsg;
    } catch (e) {
        // ignore json parse error
    }
    throw new Error(`${errorMsg} (${response.status})`);
  }

  return response.json();
};

export const askQuestion = async (question: string): Promise<AskResponse> => {
  const response = await fetch(`${BASE_URL}/ask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    let errorMsg = 'Failed to get answer';
    try {
        const errorData = await response.json();
        errorMsg = errorData.detail || errorMsg;
    } catch (e) {
        // ignore json parse error
    }
    throw new Error(`${errorMsg} (${response.status})`);
  }

  return response.json();
};