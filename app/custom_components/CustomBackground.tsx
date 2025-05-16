import { View, ViewStyle, FlexStyle } from 'react-native';
import { ReactNode } from 'react';

type Props = {
    children: ReactNode;
    containerHeight?: number;
    style?: ViewStyle;
    direction?: FlexStyle['flexDirection'];
    gap?: number;
};

export default function CustomBackground({
                                             children,
                                             containerHeight,
                                             style,
                                             direction = 'column',
                                             gap = 5,
                                         }: Props) {
    const isRow = direction === 'row' || direction === 'row-reverse';

    const spacedChildren = Array.isArray(children)
        ? children.map((child, index) => {
            const marginStyle = isRow
                ? { marginRight: index !== children.length - 1 ? gap : 0 }
                : { marginBottom: index !== children.length - 1 ? gap : 0 };

            return (
                <View key={index} style={marginStyle}>
                    {child}
                </View>
            );
        })
        : children;

    return (
        <View
            className="relative bg-[#04090e] justify-center items-center w-full"
            style={[
                {
                    height: containerHeight ?? '100%',
                    borderRadius: 0,
                    overflow: 'hidden', // ✅ Ensures children (like bg layers) follow radius
                },
                style,
            ]}
        >
            {/* Background stacked layers */}
            <View
                className="absolute bg-[#0e141c] top-0 left-0"
                style={{
                    width: '80%',
                    height: '95%',
                    borderBottomRightRadius: 80,
                }}
            />
            <View
                className="absolute bg-[#111a24] top-0 left-0"
                style={{
                    width: '50%',
                    height: '85%',
                    borderBottomRightRadius: 80,
                }}
            />

            {/* Foreground content */}
            <View
                className="flex-1 w-full justify-center items-center z-10"
                style={{ flexDirection: direction }}
            >
                {spacedChildren}
            </View>
        </View>
    );
}




