import { useState, useCallback, useRef } from 'react';
import { Location, GeneratedImages } from '../types';

// Request queue to prevent concurrent API calls and manage rate limits
let requestQueue: Promise<any> = Promise.resolve();
let lastRequestTime = 0;
const RATE_LIMIT_DELAY = 2000; // 2 seconds between requests

export function useImageGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState<'cad' | 'hologram' | 'lineArt' | null>(null);
  const retryCountRef = useRef(0);

  // 最適化されたBase64変換処理（非ブロッキング）
  const convertBase64ToFileAsync = useCallback(async (imageData: string): Promise<File> => {
    return new Promise((resolve, reject) => {
      try {
        const base64Data = imageData.split(',')[1];
        
        // 小さなチャンクに分けて処理することでUIブロックを防止
        const chunkSize = 1024 * 8; // 8KB chunks
        const binaryData = atob(base64Data);
        const bytes = new Uint8Array(binaryData.length);
        
        let currentIndex = 0;
        
        const processChunk = () => {
          const endIndex = Math.min(currentIndex + chunkSize, binaryData.length);
          
          for (let i = currentIndex; i < endIndex; i++) {
            bytes[i] = binaryData.charCodeAt(i);
          }
          
          currentIndex = endIndex;
          
          if (currentIndex < binaryData.length) {
            // 次のチャンクを非同期で処理
            setTimeout(processChunk, 0);
          } else {
            // 変換完了
            const blob = new Blob([bytes], { type: 'image/png' });
            const imageFile = new File([blob], 'map.png', { type: 'image/png' });
            resolve(imageFile);
          }
        };
        
        processChunk();
      } catch (error) {
        reject(error);
      }
    });
  }, []);

  // Rate limiting utility function
  const waitForRateLimit = useCallback(async (): Promise<void> => {
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    
    if (timeSinceLastRequest < RATE_LIMIT_DELAY) {
      const waitTime = RATE_LIMIT_DELAY - timeSinceLastRequest;
      console.log(`⏱️ Rate limiting: waiting ${waitTime}ms before next request`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    lastRequestTime = Date.now();
  }, []);

  // Exponential backoff retry mechanism
  const retryWithBackoff = useCallback(async <T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> => {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        
        // Check if it's a rate limit error
        if (errorMessage.includes('Rate Limit') || errorMessage.includes('429')) {
          if (attempt === maxRetries) {
            throw new Error(`Rate limit exceeded after ${maxRetries + 1} attempts. Please wait a few minutes before trying again.`);
          }
          
          // Exponential backoff: 1s, 2s, 4s, 8s...
          const delay = baseDelay * Math.pow(2, attempt);
          console.log(`🔄 Rate limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries + 1})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        // For non-rate-limit errors, retry once with shorter delay
        if (attempt < 1 && (errorMessage.includes('Server Error') || errorMessage.includes('503') || errorMessage.includes('502'))) {
          console.log(`🔄 Server error, retrying in ${baseDelay}ms (attempt ${attempt + 1}/${maxRetries + 1})`);
          await new Promise(resolve => setTimeout(resolve, baseDelay));
          continue;
        }
        
        // If it's not a retryable error or we've exhausted retries, throw
        throw error;
      }
    }
    
    throw new Error('Unexpected error in retry mechanism');
  }, []);

  const generateSingleImage = useCallback(async (
    imageData: string, 
    sceneName: string, 
    location: Location,
    style: string = 'architectural'
  ): Promise<string> => {
    // Queue this request to prevent concurrent API calls
    return requestQueue = requestQueue.then(async () => {
      await waitForRateLimit();
      
      const startTime = Date.now();
      console.log(`🎨 Starting ${sceneName} generation for location:`, location.address.substring(0, 50) + '...');

      // Validate configuration with fallback
      if (!globalThis.ywConfig?.ai_config?.[sceneName]) {
        console.warn(`⚠️ AI Config not found for ${sceneName}, using fallback configuration`);
        
        // Create fallback configuration
        const fallbackConfig = {
          model: 'nano-banana',
          response_format: 'b64_json',
          n: 1,
          prompt_template: (variables: any) => {
            if (sceneName === 'isometric_generator') {
              return `Create a Minecraft HD-2D style isometric architectural drawing. Location: ${variables.location}. 
              Requirements: ${variables.requirements}
              Style: Minecraft voxel blocks in HD-2D pixel art style with precise dimensional annotations. Use vibrant Minecraft color palette with proper block textures (stone, wood, glass, etc.). Show measurements with extension lines and numerical labels. Create a 1024x1024 pixel image.`;
            } else if (sceneName === 'hologram_generator') {
              return `Transform this Minecraft building into a glowing holographic technical blueprint. Location: ${variables.location}. 
              Style: Futuristic holographic blueprint with cyan/blue glowing wireframe lines showing the Minecraft block structure. Include dimensional annotations and measurements. Maintain voxel grid system. Create a 1024x1024 pixel image.`;
            } else {
              return `Convert this Minecraft building into a pure monochrome technical line art drawing. Location: ${variables.location}. 
              Style: Clean black and white technical drawing showing block structure, dimensions, and architectural details. Include measurement annotations and extension lines. Maintain isometric perspective. Create a 1024x1024 pixel image.`;
            }
          }
        };
        
        var config = fallbackConfig;
      } else {
        var config = globalThis.ywConfig.ai_config[sceneName];
      }
      
      // Build prompt based on scene with Google Maps data integration
      const variables = {
        style,
        location: location.address,
        locationContext: `Location: ${location.address}. Coordinates: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}. Area: approximately 50m x 50m capture zone`,
        requirements: `Minecraft HD-2D pixel art style with architectural precision. Create detailed voxel-based isometric buildings with:
- Minecraft-style block construction (1x1x1 meter blocks)
- HD-2D aesthetic: high-resolution pixel art with depth and shading
- Precise measurements and dimensions labeled in meters
- Extension lines and dimension annotations for:
  * Building widths and lengths (e.g., "15m", "8m")
  * Road widths (typically 6m for local roads, 9m for main roads)
  * Plot boundaries and setbacks (e.g., "3m setback")
  * Building heights in block units (e.g., "4 blocks = 4m")
- Technical drawing style with clean dimension lines
- Vibrant Minecraft color palette with proper block textures
- Isometric 45-degree angle perspective`
      };

      const prompt = config.prompt_template ? config.prompt_template(variables) : 
        `Generate ${sceneName} illustration for ${location.address}. Create a 1024x1024 pixel image.`;

      console.log('🤖 AI API Request (Image Generation):', {
        model: config.model,
        scene: sceneName,
        location: location.address.substring(0, 100) + '...',
        parameters: {
          response_format: config.response_format || 'b64_json',
          n: config.n || 1
        }
      });

      // Wrap the API call with retry logic
      return await retryWithBackoff(async () => {
        // 最適化されたBase64変換処理を使用
        const imageFile = await convertBase64ToFileAsync(imageData);

        const formData = new FormData();
        formData.append('model', config.model);
        formData.append('prompt', prompt);
        formData.append('response_format', config.response_format || 'b64_json');
        formData.append('image', imageFile);
        
        // nano-bananaモデルはsizeパラメータをサポートしていない可能性があるため削除

        // タイムアウト付きのAPI呼び出し（60秒 - rate limitingを考慮して延長）
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);

        // Enhanced error logging for debugging
        console.log('🔧 API Request Details:', {
          url: 'https://api.youware.com/public/v1/ai/images/edits',
          model: config.model,
          prompt: prompt.substring(0, 100) + '...',
          imageSize: imageFile.size,
          scene: sceneName
        });

        // Use direct API endpoint instead of aiapp subdomain
        const response = await fetch('https://api.youware.com/public/v1/ai/images/edits', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer sk-YOUWARE'
          },
          body: formData,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          let errorData = {};
          
          // Properly handle JSON parsing errors
          if (errorText) {
            try {
              errorData = JSON.parse(errorText);
            } catch (jsonError) {
              errorData = { message: errorText };
            }
          }
          
          console.error('❌ API Error - Image generation request failed:', {
            status: response.status,
            statusText: response.statusText,
            error: errorData,
            model: config.model,
            scene: sceneName,
            processingTime: `${Date.now() - startTime}ms`
          });
          
          // 特定のエラーに対してより具体的なメッセージを提供
          if (response.status === 429) {
            throw new Error(`API Rate Limit Exceeded - Too many requests. Please wait a moment and try again.`);
          } else if (response.status === 503 || response.status === 502) {
            throw new Error(`Server Temporarily Unavailable - The AI service is currently overloaded. Please try again in a few minutes.`);
          } else if (response.status >= 500) {
            throw new Error(`Server Error - The AI service encountered an internal error. Please try again later.`);
          }
          
          throw new Error(`API Error - Image generation request failed: ${response.status} ${response.statusText} - ${errorData.message || errorText || 'Unknown error'}`);
        }

        const data = await response.json();

        console.log('✅ AI API Response (Image Generation):', {
          model: config.model,
          scene: sceneName,
          responseFormat: 'b64_json',
          imagesGenerated: data.data ? data.data.length : 0,
          processingTime: `${Date.now() - startTime}ms`
        });

        if (data && data.data && data.data.length > 0) {
          const imageData = data.data[0];
          let finalImageUrl;
          
          // nano-bananaはb64_jsonとurlの両方をサポート
          if (imageData.b64_json) {
            // Base64データの検証を追加
            const b64Data = imageData.b64_json;
            if (b64Data && b64Data.length > 0) {
              finalImageUrl = `data:image/png;base64,${b64Data}`;
              console.log('✅ Base64画像データを正常に処理:', {
                model: config.model,
                scene: sceneName,
                dataLength: b64Data.length,
                preview: b64Data.substring(0, 50) + '...'
              });
            } else {
              console.error('❌ API Error - Empty base64 data:', imageData);
              throw new Error('API Error - Empty base64 data received');
            }
          } else if (imageData.url) {
            finalImageUrl = imageData.url;
            console.log('✅ URL画像データを正常に処理:', {
              model: config.model,
              scene: sceneName,
              url: finalImageUrl
            });
          } else {
            console.error('❌ API Error - No image data found in response:', imageData);
            throw new Error('API Error - No image data found in response');
          }
          
          // 画像データの有効性を追加チェック
          if (!finalImageUrl || finalImageUrl.length === 0) {
            console.error('❌ API Error - Invalid image URL generated:', finalImageUrl);
            throw new Error('API Error - Invalid image URL generated');
          }
          
          return finalImageUrl;
        } else {
          console.error('❌ API Error - Invalid response format:', data);
          throw new Error('API Error - Invalid response format');
        }
      });
    }).catch((error) => {
      console.error('❌ API Error - Image generation failed:', {
        model: config.model,
        scene: sceneName,
        error: (error as Error).message,
        processingTime: `${Date.now() - startTime}ms`,
        stack: (error as Error).stack
      });
      
      // タイムアウトエラーの処理
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Timeout Error - Image generation took too long (>60s). The server may be overloaded. Please try again later.`);
      }
      
      // ネットワークエラーの処理
      if ((error as Error).message.includes('Load failed') || (error as Error).message.includes('fetch')) {
        throw new Error(`Network Error - Could not connect to image generation service. Please check your internet connection and try again.`);
      }
      
      // 既に詳細なエラーメッセージがある場合はそのまま渡す
      if ((error as Error).message.includes('API Rate Limit') || 
          (error as Error).message.includes('Server Temporarily Unavailable') ||
          (error as Error).message.includes('Server Error')) {
        throw error;
      }
      
      throw new Error(`API Error - Image generation failed: ${(error as Error).message}`);
    });
  }, [convertBase64ToFileAsync, waitForRateLimit, retryWithBackoff]);

  const generateImages = useCallback(async (
    mapImage: string, 
    location: Location,
    onStepComplete?: (step: 'cad' | 'hologram' | 'lineArt', image: string) => void
  ): Promise<GeneratedImages> => {
    setIsGenerating(true);
    
    const images: GeneratedImages = {
      cad: null,
      hologram: null,
      lineArt: null
    };

    try {
      console.log('🚀 Rate-limited sequential image generation pipeline starting...');

      // Step 1: Generate CAD isometric illustration first (base image)
      console.log('📐 アイソメトリックCAD図面を生成中...');
      setCurrentStep('cad');
      images.cad = await generateSingleImage(
        mapImage, 
        'isometric_generator', 
        location, 
        'CAD isometric architectural'
      );
      if (onStepComplete) onStepComplete('cad', images.cad);

      // Step 2: Generate hologram version (sequential to avoid rate limits)
      console.log('🔮 ホログラム版を生成中（CAD図面ベース）...');
      setCurrentStep('hologram');
      images.hologram = await generateSingleImage(
        images.cad, // Use CAD image as base instead of map
        'hologram_generator', 
        location, 
        'holographic blueprint'
      );
      if (onStepComplete) onStepComplete('hologram', images.hologram);

      // Step 3: Generate line art version (sequential to avoid rate limits)
      console.log('📏 線画版を生成中（CAD図面ベース）...');
      setCurrentStep('lineArt');
      images.lineArt = await generateSingleImage(
        images.cad, // Use CAD image as base instead of map
        'line_art_generator', 
        location, 
        'monochrome line art'
      );
      if (onStepComplete) onStepComplete('lineArt', images.lineArt);

      console.log('🎉 Rate-limited sequential image generation pipeline completed successfully!');
      return images;

    } catch (error) {
      console.error('❌ Image generation pipeline failed:', error);
      
      // タイムアウトエラーの特別処理
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Image generation timed out. The server may be overloaded. Please try again later.');
      }
      
      // より詳細なエラー情報を提供
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Image generation failed: ${errorMessage}`);
    } finally {
      setIsGenerating(false);
      setCurrentStep(null);
    }
  }, [generateSingleImage]);

  return {
    generateImages,
    generateSingleImage, // 個別画像生成も外部に公開（キャッシュやテスト用）
    isGenerating,
    currentStep
  };
}