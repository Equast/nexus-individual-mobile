import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    SafeAreaView,
    KeyboardAvoidingView,
    ScrollView,
    Platform,
    Alert
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import CustomBackground from "@/app/custom_components/CustomBackground";
import * as DocumentPicker from 'expo-document-picker';

export default function MedicalRecordHistoryPage() {
    const inputs = useRef<Array<TextInput | null>>([]);
    const router = useRouter();

    return(
        <SafeAreaView className="flex-1 bg-[#04090e]">
            {/* Fixed Header */}
            <AuthCustomHeader
                title="Medical Record History"
                subtitle="Chronological Record History"
            />

            {/* Scrollable Body  to display list of all uploaded documents with their metadata*/}
            <View className="flex-1 bg-gray-300 relative">
                <ScrollView
                    contentContainerStyle={{flexGrow: 1}}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >



                </ScrollView>
            </View>

        </SafeAreaView>
    );
}