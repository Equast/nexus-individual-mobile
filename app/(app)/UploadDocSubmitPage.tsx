import React, { useEffect, useState } from 'react';
import { View, Text,SafeAreaViewBase, ActivityIndicator, SafeAreaView, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import CustomBackground from "@/app/custom_components/CustomBackground";
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../utils/api';
import * as mime from 'react-native-mime-types';



export default function UploadDocSubmitPage() {
    const [status, setStatus] = useState<'submitting' | 'success' | 'fail'>('submitting');
    const router = useRouter();

    const {
        uri,
        fileName,
        recordType,
        centerId,
        doctorId,
        diagnosis,
        specialization,
    } = useLocalSearchParams<{
        uri: string;
        fileName: string;
        recordType: string;
        centerId: string;
        doctorId: string;
        diagnosis: string;
        specialization: string;
    }>();

    useEffect(() => {
        const upload = async () => {
            try {
                const firebaseId = await AsyncStorage.getItem('firebaseId');
                if (!firebaseId || !uri) throw new Error('Missing firebaseId or file path');

                const fileType = mime.lookup(uri as string) || 'application/pdf';
                const formData = new FormData();

                formData.append('userId', firebaseId);
                formData.append('type', recordType);
                formData.append('hospitalId', centerId);
                formData.append('doctorId', doctorId);
                formData.append('diagnosis', diagnosis);
                formData.append('department', specialization);
                formData.append('file', {
                    uri: uri as string,
                    type: fileType,
                    name: fileName || 'document.pdf',
                } as any);

                const response = await api.post('/users-doc/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });

                console.log('✅ Upload success:', response.data);
                setStatus('success');

                setTimeout(() => {
                    router.replace('/RecordPage');
                }, 3000);
            } catch (err) {
                console.error('❌ Upload failed:', err);
                setStatus('fail');
            }
        };

        upload();
    }, []);

    return (
        <CustomBackground>
            <SafeAreaView className="flex-1  justify-center items-center px-6">
                {status === 'submitting' && (
                    <>
                        <Text className="text-xl font-semibold text-white">Submitting...</Text>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <Image
                            source={require('../../assets/images/signup_verified_icon.png')}
                            style={{ width: 100, height: 100 }}
                            resizeMode="contain"
                        />
                        <Text className="mt-4 text-lg font-semibold text-green-600">Successfully Added</Text>
                    </>
                )}

                {status === 'fail' && (
                    <>
                        <Text className="mt-4 text-lg font-semibold text-red-500">❌ Failed to Upload</Text>
                    </>
                )}
            </SafeAreaView>
        </CustomBackground>
    );
}
