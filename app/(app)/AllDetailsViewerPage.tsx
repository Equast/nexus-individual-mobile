import React, { useEffect, useState } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    ActivityIndicator,
    Alert,
    TouchableOpacity,
    Image,
    ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function AllDetailsViewerPage() {
    const router = useRouter();
    const {
        uri,
        name,
        type,
        diagnosis,
        department,
        date,
        hospitalId,
        doctorId,
    } = useLocalSearchParams<{
        uri: string;
        name: string;
        type: string;
        diagnosis: string;
        department: string;
        date: string;
        hospitalId: string;
        doctorId: string;
    }>();

    const decodedUri = decodeURIComponent(uri);
    const [pdfBase64, setPdfBase64] = useState<string | null>(null);
    const [pageNumber, setPageNumber] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const loadPDF = async () => {
            setLoading(true);
            try {
                const cleanedUri = decodedUri.split('?')[0];
                const base64 = await FileSystem.readAsStringAsync(cleanedUri, {
                    encoding: FileSystem.EncodingType.Base64,
                });

                setPdfBase64(base64.replace(/(\r\n|\n|\r)/gm, ''));
            } catch (error) {
                console.warn('⚠️ Local file read failed, falling back to fresh fileUrl...');

                try {
                    const userId = await AsyncStorage.getItem('firebaseId');
                    if (!userId) throw new Error('Missing userId or doctorId');

                    const res = await fetch(
                        `https://your-api-domain.com/api/document-pull/${userId}/All`
                    );
                    const data = await res.json();
                    const doc = data.documents.find((d: any) => d._id === doctorId);

                    if (doc?.fileUrl) {
                        router.replace({
                            pathname: '/FallbackWebViewerPage',
                            params: { uri: encodeURIComponent(doc.fileUrl) },
                        });
                    } else {
                        Alert.alert('Error', 'Document not found from backend.');
                        router.back();
                    }
                } catch (networkErr) {
                    console.error('❌ Network fallback failed:', networkErr);
                    Alert.alert('Error', 'Unable to load document from network.');
                    router.back();
                }
            } finally {
                setLoading(false);
            }
        };

        loadPDF();
    }, [decodedUri]);

    const injectedJS = pdfBase64
        ? `
      const pdfData = atob("${pdfBase64}");
      const loadingTask = pdfjsLib.getDocument({ data: pdfData });
      loadingTask.promise.then(function(pdf) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ totalPages: pdf.numPages }));
        pdf.getPage(${pageNumber}).then(function(page) {
          const containerHeight = window.innerHeight - 48;
          const containerWidth = window.innerWidth - 32;
          const dpr = window.devicePixelRatio || 1;
          const unscaledViewport = page.getViewport({ scale: 1 });
          const scale = Math.min(
            containerWidth / unscaledViewport.width,
            containerHeight / unscaledViewport.height
          ) * dpr;
          const viewport = page.getViewport({ scale });

          const canvas = document.getElementById('pdf-canvas');
          const context = canvas.getContext('2d');

          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = (viewport.width / dpr) + 'px';
          canvas.style.height = (viewport.height / dpr) + 'px';

          const renderContext = {
            canvasContext: context,
            viewport: viewport
          };
          page.render(renderContext);
        });
      }).catch(function (error) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ error: error.message }));
      });
      true;
    `
        : '';

    const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.10.377/pdf.min.js"></script>
        <style>
          html, body {
            margin: 0;
            padding: 0;
            overflow: hidden;
            background-color: #fff;
            height: 100%;
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          #pdf-wrapper {
            padding: 16px;
            width: 100%;
            height: 100%;
            box-sizing: border-box;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          canvas {
            display: block;
            border-radius: 12px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.1);
          }
        </style>
      </head>
      <body>
        <div id="pdf-wrapper">
          <canvas id="pdf-canvas"></canvas>
        </div>
      </body>
    </html>
  `;

    const handleWebViewMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.totalPages) {
                setTotalPages(data.totalPages);
            } else if (data.error) {
                Alert.alert('Viewer Error', data.error);
            }
        } catch (err) {
            console.error('Error parsing WebView message:', err);
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-[#04090e]">
            <AuthCustomHeader
                title="Document Viewer"
                subtitle={name || diagnosis || 'Untitled'}
            />

            <View className="flex-1 bg-white relative">
                <ScrollView
                    contentContainerStyle={{flexGrow: 1}}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View className="px-2 py-4">
                        <View className="p-4 bg-[#0e141c] rounded-2xl">
                            <View className="p-4 border-b-2 border-white rounded-2xl ">
                                <Text className="text-3xl font-extrabold text-black mb-1 text-white">{type.replace(/_/g, ' ')}</Text>
                                <Text className="text-s font-light text-white">{new Date(date).toLocaleDateString('en-GB', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                })}</Text>
                            </View>
                            <View className="p-4 bg-[#111a24] rounded-2xl mt-2">
                                <Text className="text-xl font-bold text-black mb-1 text-white">Center :</Text>
                                <Text className="text-s font-regular text-black mb-1 text-white">{hospitalId}</Text>
                            </View>
                            <View className="p-4 bg-[#111a24] rounded-2xl mt-2">
                                <Text className="text-xl font-bold text-black mb-1 text-white">Doctor :</Text>
                                <Text className="text-s font-regular text-black mb-1 text-white">{doctorId}</Text>
                            </View>
                            <View className="p-4 bg-[#111a24] rounded-2xl mt-2">
                                <Text className="text-xl font-bold text-black mb-1 text-white">Diagnosis :</Text>
                                <Text className="text-s font-regular text-black mb-1 text-white">{diagnosis}</Text>
                            </View>
                            <View className="p-4 bg-[#111a24] rounded-2xl mt-2">
                                <Text className="text-xl font-bold text-black mb-1 text-white">Specialization :</Text>
                                <Text className="text-s font-regular text-black mb-1 text-white">{department}</Text>
                            </View>
                        </View>
                    </View>
                    <View className="px-2 py-4 ">
                        <View className="flex-1 p-4 rounded-2xl">
                            <View>
                                {loading ? (
                                    <View className="flex-1 justify-center items-center">
                                        <ActivityIndicator size="large" color="#000" />
                                        <Text className="mt-4 text-gray-500">Loading PDF...</Text>
                                    </View>
                                ) : (
                                    pdfBase64 && (
                                        <WebView
                                            originWhitelist={['*']}
                                            source={{ html: htmlContent }}
                                            injectedJavaScript={injectedJS}
                                            onMessage={handleWebViewMessage}
                                            style={{ height: 400,backgroundColor: 'transparent' }}
                                            javaScriptEnabled
                                            domStorageEnabled
                                            startInLoadingState
                                        />
                                    )
                                )}
                            </View>

                            <View className="flex-row justify-between items-center px-6 py-3 bg-white">
                                <TouchableOpacity
                                    disabled={pageNumber === 1}
                                    onPress={() => setPageNumber((prev) => prev - 1)}
                                    style={{
                                        paddingHorizontal: 16,
                                        paddingVertical: 8,
                                        borderRadius: 8,
                                        backgroundColor: pageNumber === 1 ? '#e5e7eb' : '#000000',
                                    }}
                                >
                                    <Image
                                        source={require('../../assets/images/doc_view_left_arrow.png')}
                                        className="w-8 h-8"
                                        resizeMode="contain"
                                    />
                                </TouchableOpacity>

                                <Text className="text-gray-800 font-semibold">
                                    Page {pageNumber} {totalPages ? `of ${totalPages}` : ''}
                                </Text>

                                <TouchableOpacity
                                    disabled={pageNumber === totalPages}
                                    onPress={() => setPageNumber((prev) => prev + 1)}
                                    style={{
                                        paddingHorizontal: 16,
                                        paddingVertical: 8,
                                        borderRadius: 8,
                                        backgroundColor:
                                            totalPages && pageNumber === totalPages ? '#d1d5db' : '#000000',
                                    }}
                                >
                                    <Image
                                        source={require('../../assets/images/doc_view_right_arrow.png')}
                                        className="w-8 h-8"
                                        resizeMode="contain"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </View>

        </SafeAreaView>
    );
}
