import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type PaymentOptionCardProps = {
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
};

const PaymentOptionCard = ({ title, subtitle, selected, onPress }: PaymentOptionCardProps) => {
  return (
    <Pressable style={[styles.card, selected && styles.cardSelected]} onPress={onPress}>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, selected && styles.titleSelected]}>{title}</Text>
        <Text style={[styles.subtitle, selected && styles.subtitleSelected]}>{subtitle}</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D8EAF6',
    flexDirection: 'row',
    alignItems: 'center'
  },
  cardSelected: {
    backgroundColor: '#EAF7FF',
    borderColor: '#0D8DD8'
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#8EB3C8',
    alignItems: 'center',
    justifyContent: 'center'
  },
  radioSelected: {
    borderColor: '#0D8DD8'
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0D8DD8'
  },
  content: {
    flex: 1,
    marginLeft: 14
  },
  title: {
    color: '#10324A',
    fontSize: 16,
    fontWeight: '800'
  },
  titleSelected: {
    color: '#0D63A8'
  },
  subtitle: {
    marginTop: 4,
    color: '#6E899D',
    fontSize: 12,
    lineHeight: 18
  },
  subtitleSelected: {
    color: '#0F6CA5'
  }
});

export default PaymentOptionCard;
