import React, { useContext, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AuthContext } from '../../App';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import TopNav from '../components/TopNav';
import OwnerBottomNav from '../components/OwnerBottomNav';
import { fetchOwnerOrders, OrderRecord, updateOrderStatus } from '../services/firebaseService';

const OwnerHomeScreen = () => {
  const { profile } = useContext(AuthContext);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [filter, setFilter] = useState<'Today' | 'This week' | 'Month' | 'Year'>('This week');
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const data = await fetchOwnerOrders();
        setOrders(data);
      } catch {
        setOrders([]);
      }
    };
    loadOrders();
  }, []);

  const handleStatusSelect = async (orderId: string, status: OrderRecord['status']) => {
    setSaving(true);
    try {
      await updateOrderStatus(orderId, status);
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, status } : order))
      );
    } finally {
      setSaving(false);
      setMenuOpenFor(null);
    }
  };

  const now = new Date();
  const filterStart = (() => {
    const d = new Date(now);
    switch (filter) {
      case 'Today':
        d.setHours(0, 0, 0, 0);
        return d;
      case 'This week': {
        const day = d.getDay();
        const diff = (day + 6) % 7;
        d.setDate(d.getDate() - diff);
        d.setHours(0, 0, 0, 0);
        return d;
      }
      case 'Month':
        return new Date(d.getFullYear(), d.getMonth(), 1);
      case 'Year':
        return new Date(d.getFullYear(), 0, 1);
      default:
        return d;
    }
  })();

  const filteredOrders = orders.filter((order) => new Date(order.createdAt) >= filterStart);

  const totalOrders = filteredOrders.length;
  const pendingDeliveries = filteredOrders.filter((order) => order.status !== 'delivered').length;
  const orderNumber = (order?: OrderRecord) => {
    if (order?.orderNumber) return String(order.orderNumber).padStart(5, '0');
    return '00000';
  };
  const statusStyle = (status: OrderRecord['status']) => {
    switch (status) {
      case 'pending':
        return { bg: '#FEF3C7', text: '#B45309' };
      case 'confirmed':
        return { bg: '#DBEAFE', text: '#1D4ED8' };
      case 'preparing':
        return { bg: '#EDE9FE', text: '#6D28D9' };
      case 'out_for_delivery':
        return { bg: '#D1FAE5', text: '#047857' };
      case 'delivered':
        return { bg: '#DCFCE7', text: '#15803D' };
      case 'cancelled':
        return { bg: '#FEE2E2', text: '#B91C1C' };
      default:
        return { bg: '#E5E7EB', text: '#374151' };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TopNav />
      <View style={styles.body}>
        <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        <View style={styles.topRow}>
          <Text style={styles.heading}>Owner dashboard</Text>
          <Pressable style={styles.profileButton} onPress={() => navigation.navigate('Profile')}>
            <Text style={styles.profileButtonText}>Profile</Text>
          </Pressable>
        </View>
        <View style={styles.filterRow}>
          {(['Today', 'This week', 'Month', 'Year'] as const).map((label) => (
            <Pressable
              key={label}
              style={[styles.filterChip, label === filter && styles.filterChipActive]}
              onPress={() => setFilter(label)}
            >
              <Text style={[styles.filterText, label === filter && styles.filterTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.statsRow}>
          <Pressable style={styles.statCard} onPress={() => navigation.navigate('OwnerOrders')}>
            <Text style={styles.statLabel}>Orders</Text>
            <Text style={styles.statValue}>
              {totalOrders} ({filteredOrders.reduce((sum, o) => sum + o.quantity, 0)})
            </Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => navigation.navigate('OwnerOrders')}>
            <Text style={styles.statLabel}>Delivered</Text>
            <Text style={styles.statValue}>
              {filteredOrders.filter((o) => o.status === 'delivered').length} (
              {filteredOrders.filter((o) => o.status === 'delivered').reduce((sum, o) => sum + o.quantity, 0)})
            </Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => navigation.navigate('OwnerOrders')}>
            <Text style={styles.statLabel}>Pending</Text>
            <Text style={styles.statValue}>
              {filteredOrders.filter((o) => o.status !== 'delivered').length} (
              {filteredOrders.filter((o) => o.status !== 'delivered').reduce((sum, o) => sum + o.quantity, 0)})
            </Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => navigation.navigate('OwnerOrders')}>
            <Text style={styles.statLabel}>Total</Text>
            <Text style={styles.statValue}>₹{filteredOrders.reduce((sum, o) => sum + o.quantity * 20, 0)}</Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => navigation.navigate('OwnerOrders')}>
            <Text style={styles.statLabel}>Received</Text>
            <Text style={styles.statValue}>₹{filteredOrders.reduce((sum, o) => sum + (o.paidAmount ?? 0), 0)}</Text>
          </Pressable>
          <Pressable style={styles.statCard} onPress={() => navigation.navigate('OwnerOrders')}>
            <Text style={styles.statLabel}>Pending</Text>
            <Text style={styles.statValue}>
              ₹{Math.max(filteredOrders.reduce((sum, o) => sum + o.quantity * 20, 0) - filteredOrders.reduce((sum, o) => sum + (o.paidAmount ?? 0), 0), 0)}
            </Text>
          </Pressable>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent orders</Text>
          {filteredOrders.slice(0, 4).map((order) => (
            <Pressable
              key={order.id}
              style={styles.orderRow}
              onPress={() => navigation.navigate('OrderDetails', { orderId: order.id! })}
            >
              <View>
                <Text style={styles.orderPrimary}>#{orderNumber(order)} • {order.customerName}</Text>
                <Text style={styles.orderSecondary}>{order.quantity} cans • {order.paymentMethod}</Text>
              </View>
              <View style={styles.statusMenu}>
                {(() => {
                  const style = statusStyle(order.status);
                  return (
                <Pressable
                  style={[styles.statusChip, { backgroundColor: style.bg }]}
                  onPress={() => setMenuOpenFor(menuOpenFor === order.id ? null : order.id!)}
                  disabled={saving}
                >
                  <Text style={[styles.orderStatus, { color: style.text }]}>{order.status.toUpperCase()}</Text>
                </Pressable>
                  );
                })()}
                {menuOpenFor === order.id ? (
                  <View style={styles.statusDropdown}>
                    {(['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'] as Array<OrderRecord['status']>).map(
                      (status) => {
                        const style = statusStyle(status);
                        return (
                          <Pressable
                            key={status}
                            style={styles.statusOption}
                            onPress={() => handleStatusSelect(order.id!, status)}
                          >
                            <Text style={[styles.statusOptionText, { color: style.text }]}>{status.toUpperCase()}</Text>
                          </Pressable>
                        );
                      }
                    )}
                  </View>
                ) : null}
              </View>
            </Pressable>
          ))}
          {orders.length === 0 ? (
            <Text style={styles.emptyText}>No orders yet.</Text>
          ) : null}
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Approve customers</Text>
          <Text style={styles.cardText}>Review new signups and approve phone numbers to enable ordering.</Text>
          <Pressable style={styles.button} onPress={() => navigation.navigate('OwnerApprovals')}>
            <Text style={styles.buttonText}>Approve customers</Text>
          </Pressable>
        </View>
        </ScrollView>
        <OwnerBottomNav active="OwnerHome" />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F8FF'
  },
  body: {
    flex: 1
  },
  content: {
    padding: 24,
    paddingBottom: 120
  },
  scroll: {
    flex: 1
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  profileButton: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16
  },
  profileButtonText: {
    color: '#006289',
    fontWeight: '700'
  },
  heroCard: {
    backgroundColor: 'white',
    borderRadius: 28,
    padding: 24,
    marginBottom: 20,
    boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.10)'
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A'
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F1F5F9'
  },
  filterChipActive: {
    backgroundColor: '#0B61A4'
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569'
  },
  filterTextActive: {
    color: 'white'
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    lineHeight: 22
  },
  badge: {
    position: 'absolute',
    top: 24,
    right: 24,
    backgroundColor: '#E0F2FE',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  badgeText: {
    color: '#0369A1',
    fontWeight: '700'
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
    flexWrap: 'wrap'
  },
  statCard: {
    width: '30%',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 14,
    boxShadow: '0px 6px 18px rgba(0, 0, 0, 0.08)'
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.8
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A'
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 20,
    marginBottom: 18,
    boxShadow: '0px 4px 14px rgba(0, 0, 0, 0.10)'
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: '#E5E7EB'
  },
  orderPrimary: {
    fontWeight: '700',
    color: '#0F172A'
  },
  orderSecondary: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 4
  },
  orderStatus: {
    fontWeight: '800',
    fontSize: 12
  },
  statusMenu: {
    alignItems: 'flex-end'
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999
  },
  statusDropdown: {
    marginTop: 6,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden'
  },
  statusOption: {
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  statusOptionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A'
  },
  cardText: {
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 22
  },
  button: {
    backgroundColor: '#006289',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center'
  },
  buttonText: {
    color: 'white',
    fontWeight: '700'
  },
  emptyText: {
    color: '#64748B',
    marginTop: 8
  }
});

export default OwnerHomeScreen;
