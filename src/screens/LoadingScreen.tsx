import React from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from 'react-native';

const LoadingScreen = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <ActivityIndicator size="large" color="#1877F2" />
        <Text style={styles.text}>Starting Thanni CAN...</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FF'
  },
  card: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: 'white',
    boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.12)',
    alignItems: 'center'
  },
  text: {
    marginTop: 16,
    fontSize: 16,
    color: '#333'
  }
});

export default LoadingScreen;
