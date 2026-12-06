import type { UploadProgressSnapshot, UploadTransportResult } from './types';

export interface XhrSendOptions {
  readonly url: string;
  readonly method: 'POST' | 'PUT' | 'PATCH';
  readonly body: FormData | Blob;
  readonly headers: Readonly<Record<string, string>>;
  readonly withCredentials: boolean;
  readonly signal: AbortSignal;
  readonly onProgress: (snapshot: UploadProgressSnapshot) => void;
}

function parseXhrHeaders(rawHeaders: string): Readonly<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const line of rawHeaders.split('\r\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) {
      const key = line.slice(0, colon).trim().toLowerCase();
      result[key] = line.slice(colon + 1).trim();
    }
  }
  return result;
}

function parseXhrBody(responseText: string, contentType: string): unknown {
  if (!responseText) return null;
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(responseText) as unknown;
    } catch {
      return responseText;
    }
  }
  return responseText;
}

/**
 * Executes an upload HTTP request with real XHR progress events and AbortSignal cancellation.
 */
export function sendXhrUpload(options: XhrSendOptions): Promise<UploadTransportResult> {
  if (typeof XMLHttpRequest === 'undefined') {
    return Promise.reject(new Error('XMLHttpRequest is unavailable in this environment.'));
  }

  return new Promise<UploadTransportResult>((resolve, reject) => {
    if (options.signal.aborted) {
      reject(new DOMException('Upload aborted', 'AbortError'));
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open(options.method, options.url, true);
    xhr.withCredentials = options.withCredentials;

    for (const [key, value] of Object.entries(options.headers)) {
      xhr.setRequestHeader(key, value);
    }

    const handleAbort = (): void => {
      xhr.abort();
      reject(new DOMException('Upload aborted', 'AbortError'));
    };

    options.signal.addEventListener('abort', handleAbort, { once: true });

    xhr.upload.onprogress = (event: ProgressEvent) => {
      if (event.lengthComputable) {
        options.onProgress({ loaded: event.loaded, total: event.total });
      }
    };

    xhr.onload = () => {
      options.signal.removeEventListener('abort', handleAbort);
      const headers = parseXhrHeaders(xhr.getAllResponseHeaders());
      const contentType = headers['content-type'] ?? '';
      const body = parseXhrBody(xhr.responseText, contentType);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ status: xhr.status, body, headers });
      } else {
        reject(new Error(`Upload failed with HTTP ${xhr.status}: ${xhr.statusText || 'Error'}`));
      }
    };

    xhr.onerror = () => {
      options.signal.removeEventListener('abort', handleAbort);
      reject(new Error('Network error occurred during upload.'));
    };

    xhr.send(options.body);
  });
}
