import React, { useState } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    ScrollView,
    Platform,
    Modal,
    TouchableWithoutFeedback,
    Pressable,
    Alert,
    FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AntDesign } from '@expo/vector-icons';
import AppCustomHeader from '@/app/custom_components/AppCustomHeader';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../utils/api';
import * as FileSystem from 'expo-file-system';
import * as mime from 'react-native-mime-types';


export default function UploadDocDetailsPage() {
    const router = useRouter();
    const { uri, name } = useLocalSearchParams<{ uri: string; name: string }>();
    const [step, setStep] = useState(1);

    // All field states
    const [fileName, setFileName] = useState(name || '');
    const [centerId, setCenterId] = useState('');
    const [doctorId, setDoctorId] = useState('');
    const [diagnosis, setDiagnosis] = useState('');
    const [specialization, setSpecialization] = useState('');

    const [recordType, setRecordType] = useState('');
    const [isRecordTypeModalVisible, setRecordTypeModalVisible] = useState(false);

    const recordTypeOptions = ['Prescription', 'Radiograph', 'Lab Report'];


    const handleNext = () => {
        if (step < 4) {
            setStep(step + 1);
        } else {
            // Convert "Lab Report" → "Lab_Report" only for API
            const apiRecordType = recordType.replace(/\s+/g, '_');

            router.push({
                pathname: '/UploadDocSubmitPage',
                params: {
                    uri,
                    fileName,
                    recordType: apiRecordType, // sent to backend as Lab_Report
                    centerId,
                    doctorId,
                    diagnosis,
                    specialization,
                },
            });
        }
    };




    // const handleNext = () => {
    //     if (step < 4) {
    //         setStep(step + 1);
    //     } else {
    //         router.push({
    //             pathname: '/UploadDocSubmitPage',
    //             params: {
    //                 uri,
    //                 fileName,
    //                 recordType,
    //                 centerId,
    //                 doctorId,
    //                 diagnosis,
    //                 specialization,//department
    //             },
    //         });
    //     }
    // };

    const handlePrevious = () => {
        if (step > 1) {
            setStep(step - 1);
        }
    };

    const renderField = (
        label: string,
        placeholder: string,
        value?: string,
        onChangeText?: (text: string) => void
    ) => (
        <View className="w-full mb-6 relative bg-white">
            <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                {label}
            </Text>
            <TextInput
                placeholder={placeholder}
                value={value}
                onChangeText={onChangeText}
                className="min-w-20 h-[70px] text-2xl text-gray-800 bg-white pt-4 pb-2 px-4 rounded-xl border-4 border-gray-300 tracking-[0.1em]"
                style={{ textAlignVertical: 'center' }}
            />
        </View>
    );

    const renderSummaryRow = (label: string, value: string) => (
        <View className="w-full mb-4">
            <Text className="text-sm text-gray-500 mb-1">{label}</Text>
            <Text className="text-lg font-semibold text-gray-800 bg-gray-100 px-4 py-3 rounded-xl">
                {value || '—'}
            </Text>
        </View>
    );

    const renderStepFields = () => {
        switch (step) {
            case 1:
                return (
                    <>
                        {renderField('File Name', 'Enter file name', fileName, setFileName)}

                        {/* Custom Touchable for Record Type */}
                        <View className="w-full mb-6 relative bg-white">
                            <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                Record Type
                            </Text>

                            <TouchableOpacity
                                onPress={() => setRecordTypeModalVisible(true)}
                                className="min-w-20 h-[70px] flex-row justify-between items-center px-4 rounded-xl border-4 border-gray-300 bg-white"
                            >
                                <Text
                                    className={`text-2xl tracking-[0.2em] ${
                                        recordType ? 'text-gray-800' : 'text-gray-400'
                                    }`}
                                >
                                    {recordType || 'Select record type'}
                                </Text>
                                <AntDesign name="down" size={20} color="#6B7280"  />
                            </TouchableOpacity>
                        </View>
                    </>
                );

            case 2:
                return (
                    <>
                        {renderField('Center ID', 'Enter center ID', centerId, setCenterId)}
                        {renderField('Doctor ID', 'Enter doctor ID', doctorId, setDoctorId)}
                    </>
                );
            case 3:
                return (
                    <>
                        {renderField('Diagnosis', 'Enter diagnosis', diagnosis, setDiagnosis)}
                        {renderField('Specialization', 'Enter specialization', specialization, setSpecialization)}
                    </>
                );
            case 4:
                return (
                    <>
                        {renderSummaryRow('File Name', fileName)}
                        {renderSummaryRow('Record Type', recordType)}
                        {renderSummaryRow('Center ID', centerId)}
                        {renderSummaryRow('Doctor ID', doctorId)}
                        {renderSummaryRow('Diagnosis', diagnosis)}
                        {renderSummaryRow('Specialization', specialization)}
                    </>
                );
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <AppCustomHeader
                title="Document Details"
                subtitle={step === 4 ? 'Review all entered information' : 'Fill in details of document'}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
                className="flex-1"
            >
                {/* ✅ Scrollable Form Area */}
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        flexGrow: 1,
                        justifyContent: 'center',
                        paddingHorizontal: 24,
                        paddingBottom: 100,
                        paddingTop: 42,
                    }}
                >
                    <View>
                        {renderStepFields()}
                    </View>
                </ScrollView>


                {/* ✅ Fixed Footer Buttons */}
                <View className="absolute bottom-0 left-0 right-0 px-6 py-6 flex-row justify-between space-x-4 z-50 bg-white">
                    <TouchableOpacity
                        onPress={handlePrevious}
                        disabled={step === 1}
                        style={{
                            backgroundColor: step === 1 ? '#d1d5db' : '#000000',
                            paddingVertical: 16,
                            borderRadius: 16,
                            flex: 1,
                            alignItems: 'center',
                            marginRight: 8,
                        }}
                    >
                        <Text className="text-white font-semibold">Previous</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleNext}
                        style={{
                            backgroundColor: '#2563eb',
                            paddingVertical: 16,
                            borderRadius: 16,
                            flex: 1,
                            alignItems: 'center',
                            marginLeft: 8,
                        }}
                    >
                        <Text className="text-white font-semibold">
                            {step < 4 ? 'Next' : 'Submit'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
            <Modal
                animationType="slide"
                transparent={true}
                visible={isRecordTypeModalVisible}
                onRequestClose={() => setRecordTypeModalVisible(false)}
            >
                <Pressable
                    onPress={() => setRecordTypeModalVisible(false)}
                    className="flex-1 bg-black/40 justify-center items-center px-4"
                >
                    <View className="w-full max-w-md bg-white rounded-2xl p-6">
                        <Text className="text-lg font-semibold text-gray-800 mb-4">Select Record Type</Text>

                        {recordTypeOptions.map((option) => (
                            <TouchableOpacity
                                key={option}
                                onPress={() => {
                                    setRecordType(option);
                                    setRecordTypeModalVisible(false);
                                }}
                                className="py-3 px-4 rounded-xl active:bg-gray-100"
                            >
                                <Text className="text-base text-gray-800">{option}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Pressable>
            </Modal>

        </SafeAreaView>
    );
}



