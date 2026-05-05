/**
 * Device Fingerprint Service
 * 
 * Generates a persistent device identifier based on hardware/software characteristics.
 * This fingerprint survives browser data clearing and provides secondary device recognition.
 * 
 * PRIVACY NOTE: Fingerprints are hashed and not personally identifiable.
 */

export class DeviceFingerprint {
  private static FINGERPRINT_KEY = 'forecura_device_fp';
  
  /**
   * Generate a device fingerprint based on stable characteristics
   */
  static async generate(): Promise<string> {
    try {
      const components: string[] = [];
      
      // Screen characteristics (relatively stable)
      components.push(`screen:${screen.width}x${screen.height}x${screen.colorDepth}`);
      
      // Timezone
      components.push(`tz:${Intl.DateTimeFormat().resolvedOptions().timeZone}`);
      
      // Language
      components.push(`lang:${navigator.language}`);
      
      // Platform
      components.push(`platform:${navigator.platform}`);
      
      // Hardware concurrency (CPU cores)
      components.push(`cores:${navigator.hardwareConcurrency || 'unknown'}`);
      
      // WebGL renderer (device GPU)
      const webglInfo = await this.getWebGLInfo();
      if (webglInfo) {
        components.push(`webgl:${webglInfo}`);
      }
      
      // Canvas fingerprint (lightweight)
      const canvasFp = this.getCanvasFingerprint();
      components.push(`canvas:${canvasFp}`);
      
      // Combine all components
      const fingerprintString = components.join('|');
      
      // Hash the fingerprint
      const hash = await this.hashString(fingerprintString);
      
      return hash;
    } catch (error) {
      console.error('Error generating device fingerprint:', error);
      // Fallback to random UUID if fingerprinting fails
      return crypto.randomUUID();
    }
  }
  
  /**
   * Get WebGL renderer information
   */
  private static async getWebGLInfo(): Promise<string | null> {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      
      if (!gl) return null;
      
      const debugInfo = (gl as any).getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        const renderer = (gl as any).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
        return renderer;
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }
  
  /**
   * Generate a canvas fingerprint
   */
  private static getCanvasFingerprint(): string {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) return 'no-canvas';
      
      // Draw some text
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillStyle = '#f60';
      ctx.fillRect(0, 0, 100, 50);
      ctx.fillStyle = '#069';
      ctx.fillText('Forecura', 2, 2);
      
      // Get data URL and hash it
      const dataUrl = canvas.toDataURL();
      
      // Simple hash of the canvas data
      let hash = 0;
      for (let i = 0; i < dataUrl.length; i++) {
        const char = dataUrl.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
      }
      
      return hash.toString(16);
    } catch (error) {
      return 'canvas-error';
    }
  }
  
  /**
   * Hash a string using SHA-256
   */
  private static async hashString(str: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
  }
  
  /**
   * Get or create device fingerprint
   * Checks IndexedDB first, then localStorage, then generates new
   */
  static async getOrCreate(): Promise<string> {
    try {
      // Try IndexedDB first
      const stored = await this.getFromIndexedDB();
      if (stored) {
        return stored;
      }
      
      // Try localStorage as fallback
      const localStored = localStorage.getItem(this.FINGERPRINT_KEY);
      if (localStored) {
        // Migrate to IndexedDB
        await this.saveToIndexedDB(localStored);
        return localStored;
      }
      
      // Generate new fingerprint
      const fingerprint = await this.generate();
      
      // Store in both IndexedDB and localStorage
      await this.saveToIndexedDB(fingerprint);
      localStorage.setItem(this.FINGERPRINT_KEY, fingerprint);
      
      return fingerprint;
    } catch (error) {
      console.error('Error getting/creating device fingerprint:', error);
      return crypto.randomUUID();
    }
  }
  
  /**
   * Save fingerprint to IndexedDB
   */
  private static async saveToIndexedDB(fingerprint: string): Promise<void> {
    try {
      const db = await this.openDB();
      const transaction = db.transaction(['fingerprints'], 'readwrite');
      const store = transaction.objectStore('fingerprints');
      
      await store.put({
        id: 'device_fingerprint',
        fingerprint,
        timestamp: Date.now()
      });
      
      db.close();
    } catch (error) {
      console.error('Error saving to IndexedDB:', error);
    }
  }
  
  /**
   * Get fingerprint from IndexedDB
   */
  private static async getFromIndexedDB(): Promise<string | null> {
    try {
      const db = await this.openDB();
      const transaction = db.transaction(['fingerprints'], 'readonly');
      const store = transaction.objectStore('fingerprints');
      
      return new Promise((resolve) => {
        const request = store.get('device_fingerprint');
        
        request.onsuccess = () => {
          const result = request.result;
          db.close();
          resolve(result?.fingerprint || null);
        };
        
        request.onerror = () => {
          db.close();
          resolve(null);
        };
      });
    } catch (error) {
      console.error('Error reading from IndexedDB:', error);
      return null;
    }
  }
  
  /**
   * Open IndexedDB database
   */
  private static openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('forecura_biometric', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains('fingerprints')) {
          db.createObjectStore('fingerprints', { keyPath: 'id' });
        }
        
        if (!db.objectStoreNames.contains('credentials')) {
          db.createObjectStore('credentials', { keyPath: 'id' });
        }
      };
    });
  }
}
