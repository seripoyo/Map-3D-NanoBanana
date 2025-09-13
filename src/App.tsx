import React, { useState, useCallback } from 'react';
import { GoogleMap } from './components/GoogleMap';
import { GenerationPanel } from './components/GenerationPanel';
import { MapSearch } from './components/MapSearch';
import { PresetButtons } from './components/PresetButtons';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useMapCapture } from './hooks/useMapCapture';
import { useImageGeneration } from './hooks/useImageGeneration';

function App() {
  // デフォルトで自由の女神の位置を設定
  const defaultLocation = {
    lat: 40.6892,
    lng: -74.0445,
    address: "Statue of Liberty, New York, NY, USA"
  };
  
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number, address: string} | null>(defaultLocation);
  const [mapImage, setMapImage] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<{
    cad: string | null;
    hologram: string | null;
    lineArt: string | null;
  }>({
    cad: null,
    hologram: null,
    lineArt: null,
  });

  const { captureMapArea, isCapturing } = useMapCapture();
  const { generateImages, isGenerating, currentStep } = useImageGeneration();

  const handleLocationSelect = useCallback((location: {lat: number, lng: number, address: string}) => {
    setSelectedLocation(location);
    setMapImage(null);
    setGeneratedImages({ cad: null, hologram: null, lineArt: null });
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!selectedLocation) return;

    try {
      // Step 1: Capture map area (50m² crop)
      console.log('🗺️ マップエリアをキャプチャ中:', selectedLocation);
      const capturedImage = await captureMapArea(selectedLocation);
      setMapImage(capturedImage);

      // Step 2: Generate all three versions with NanoBanana
      console.log('🎨 段階的な画像生成を開始...');
      await generateImages(capturedImage, selectedLocation, (step, image) => {
        // リアルタイム更新：生成された画像をすぐに表示
        setGeneratedImages(prev => ({
          ...prev,
          [step]: image
        }));
      });
    } catch (error) {
      console.error('❌ 生成に失敗しました:', error);
      alert('生成に失敗しました: ' + (error as Error).message);
    }
  }, [selectedLocation, captureMapArea, generateImages]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FEF7EC] to-[#EEF5FF]">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#411307] mb-2">
            どこに画像を作成しますか？
          </h1>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:custom-three-column gap-12">
          {/* Left Column */}
          <div className="space-y-6 lg:left-column">
            {/* Sample Buttons */}
            <PresetButtons onLocationSelect={handleLocationSelect} />

            {/* Search Bar */}
            <MapSearch onLocationSelect={handleLocationSelect} />
          </div>

          {/* Right Column */}
          <div className="space-y-6 lg:right-column">
            {/* Google Map - Horizontal Layout */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              {selectedLocation ? (
                <div>
                  <div className="bg-gray-100 rounded-lg overflow-hidden">
                    <GoogleMap
                      center={selectedLocation}
                      zoom={19}
                      className="w-full h-64"
                    />
                  </div>
                  <p className="text-sm text-[#8A3216] mt-2">
                    選択された場所: {selectedLocation.address}
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
                  <p className="text-gray-500">場所を選択してください</p>
                </div>
              )}
            </div>

            {/* Generate Button */}
            <div className="flex justify-center">
              <button
                onClick={handleGenerate}
                disabled={!selectedLocation || isCapturing || isGenerating}
                className="generate-button"
              >
                <span className="button-text">
                  {isCapturing 
                    ? 'マップをキャプチャ中...' 
                    : isGenerating 
                    ? `生成中... (${currentStep})` 
                    : 'Generate!'}
                </span>
                <div className="play-button">
                  <div className="play-triangle"></div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Progress Info */}
        {isGenerating && (
          <div className="mt-8 mb-6 text-center">
            <p className="text-sm text-[#8A3216]">
              段階的に生成中: アイソメトリック → ホログラム → 線画
            </p>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-[#E67D1A] to-[#2F6FFF] h-2 rounded-full transition-all duration-500"
                style={{ 
                  width: currentStep === 'cad' ? '33%' : 
                         currentStep === 'hologram' ? '66%' : 
                         currentStep === 'lineArt' ? '100%' : '0%' 
                }}
              ></div>
            </div>
          </div>
        )}

        {/* Results Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 results-section">
          <GenerationPanel
            title="3D Line Drawings"
            subtitle="3D線画"
            image={generatedImages.lineArt}
            isLoading={isGenerating && currentStep === 'lineArt' && !generatedImages.lineArt}
            bgColor="bg-white"
            borderColor="border-gray-300"
          />
          
          <GenerationPanel
            title="3D Isometric Images"
            subtitle="3Dアイソメトリック画像"
            image={generatedImages.cad}
            isLoading={isGenerating && currentStep === 'cad' && !generatedImages.cad}
            bgColor="bg-white"
            borderColor="border-[#E67D1A]"
          />
          
          <GenerationPanel
            title="3D Hologram Images"
            subtitle="3Dホログラム画像"
            image={generatedImages.hologram}
            isLoading={isGenerating && currentStep === 'hologram' && !generatedImages.hologram}
            bgColor="bg-gradient-to-br from-[#141E57] to-[#192F8F]"
            borderColor="border-[#2F6FFF]"
          />
        </div>
      </div>
    </div>
  );
}

export default App;