import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import '../firebaseConfig';

const auth = getAuth();
const db = getFirestore();
const PHONE_LOGIN_PASSWORD = 'PhoneLogin#1';

const normalizePhone = (phone: string) => phone.replace(/[^0-9+]/g, '');

const phoneToEmail = (phone: string) => {
  const normalized = normalizePhone(phone).replace(/^\+/, '');
  return `${normalized}@phone.local`;
};

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'pending';

export type DeliverySlot = 'Morning' | 'Afternoon' | 'Evening' | 'Express delivery';

export type OrderRecord = {
  id?: string;
  orderNumber?: number;
  customerId: string;
  ownerId?: string;
  customerName: string;
  phone?: string;
  address?: string;
  productName: string;
  quantity: number;
  pricePerCan: number;
  deliveryCharge: number;
  totalAmount: number;
  availableStock?: number;
  note?: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paidAmount?: number;
  deliverySlot: DeliverySlot;
  expectedDeliveryTime?: string;
  subscription?: boolean;
  status: OrderStatus;
  createdAt: number;
  updatedAt: number;
};

export type UserProfileData = {
  uid: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  role: 'customer' | 'owner';
  approved: boolean;
};

export type InventorySummary = {
  openingStock: number;
  restockedCans: number;
  soldCans: number;
  purchasePrice: number;
  sellPrice: number;
};

export type InventoryActivity = {
  id?: string;
  type: 'restock' | 'order';
  quantity: number;
  createdAt: number;
  orderId?: string;
  orderNumber?: number;
  customerName?: string;
};

type CreateOrderInput = Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>;
type UpdateOrderInput = Partial<
  Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt' | 'orderNumber' | 'status'>
>;

const normalizeStatus = (status: string | undefined): OrderStatus => {
  switch (status) {
    case 'confirmed':
      return 'confirmed';
    case 'preparing':
      return 'preparing';
    case 'out_for_delivery':
    case 'dispatched':
      return 'out_for_delivery';
    case 'delivered':
      return 'delivered';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'pending';
  }
};

const normalizeOrderRecord = (id: string, data: Partial<OrderRecord>): OrderRecord => {
  const quantity = data.quantity ?? 0;
  const pricePerCan = data.pricePerCan ?? 20;
  const deliveryCharge = data.deliveryCharge ?? 0;
  const paidAmount = data.paidAmount ?? 0;
  const paymentMethod = data.paymentMethod ?? 'Cash on Delivery';
  const paymentStatus =
    data.paymentStatus ??
    (paymentMethod === 'Cash on Delivery' ? 'unpaid' : paidAmount > 0 ? 'paid' : 'pending');
  const totalAmount = data.totalAmount ?? quantity * pricePerCan + deliveryCharge;

  return {
    id,
    orderNumber: data.orderNumber ?? 0,
    customerId: data.customerId ?? '',
    ownerId: data.ownerId,
    customerName: data.customerName ?? 'Customer',
    phone: data.phone ?? '',
    address: data.address ?? '',
    productName: data.productName ?? '20L Drinking Water Can',
    quantity,
    pricePerCan,
    deliveryCharge,
    totalAmount,
    availableStock: data.availableStock ?? 0,
    note: data.note ?? '',
    paymentMethod,
    paymentStatus,
    paidAmount,
    deliverySlot: data.deliverySlot ?? 'Morning',
    expectedDeliveryTime: data.expectedDeliveryTime ?? 'Today, 30-45 min',
    subscription: data.subscription ?? false,
    status: normalizeStatus(data.status),
    createdAt: data.createdAt ?? Date.now(),
    updatedAt: data.updatedAt ?? data.createdAt ?? Date.now()
  };
};

export const onAuthStateChangedListener = (callback: (user: any) => void) => onAuthStateChanged(auth, callback);

export const signInWithPhone = async (phone: string) => {
  const email = phoneToEmail(phone);
  try {
    return await signInWithEmailAndPassword(auth, email, PHONE_LOGIN_PASSWORD);
  } catch (error: any) {
    const normalized = normalizePhone(phone).replace(/^\+/, '');
    if (error?.code === 'auth/user-not-found' && normalized.length === 10) {
      const withCountry = `91${normalized}`;
      return signInWithEmailAndPassword(auth, `${withCountry}@phone.local`, PHONE_LOGIN_PASSWORD);
    }
    throw error;
  }
};

export const registerUserWithPhone = async (name: string, phone: string, role: 'customer' | 'owner') => {
  const email = phoneToEmail(phone);
  const credential = await createUserWithEmailAndPassword(auth, email, PHONE_LOGIN_PASSWORD);
  const user = credential.user;
  if (!user) {
    throw new Error('Unable to create user account');
  }
  const profile: UserProfileData = {
    uid: user.uid,
    name,
    email,
    phone: normalizePhone(phone),
    address: '',
    role,
    approved: role === 'owner'
  };
  await setDoc(doc(db, 'users', user.uid), profile);
  return profile;
};

const demoUsers = [
  { name: 'Sample Owner', phone: '+91 99000 02222', role: 'owner' as const, approved: true },
  { name: 'Sample Customer', phone: '+91 99000 01111', role: 'customer' as const, approved: false }
];

export const ensureDemoUsers = async () => {
  for (const demo of demoUsers) {
    const email = phoneToEmail(demo.phone);
    let user = auth.currentUser;
    if (!user || user.email !== email) {
      try {
        user = (await signInWithEmailAndPassword(auth, email, PHONE_LOGIN_PASSWORD)).user;
      } catch (error: any) {
        if (error?.code === 'auth/user-not-found') {
          user = (await createUserWithEmailAndPassword(auth, email, PHONE_LOGIN_PASSWORD)).user;
        } else {
          throw error;
        }
      }
    }

    if (user) {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          name: demo.name,
          email,
          phone: normalizePhone(demo.phone),
          address: '',
          role: demo.role,
          approved: demo.approved
        },
        { merge: true }
      );
    }
    await signOut(auth);
  }
};

export const signOutUser = async () => {
  await signOut(auth);
};

export const getUserProfile = async (uid: string): Promise<UserProfileData | null> => {
  const snapshot = await getDoc(doc(db, 'users', uid));
  return snapshot.exists() ? (snapshot.data() as UserProfileData) : null;
};

export const updateUserProfile = async (uid: string, updates: Partial<UserProfileData>) => {
  await setDoc(doc(db, 'users', uid), updates, { merge: true });
};

export const findAvailableOwner = async (): Promise<string | null> => {
  const querySnapshot = await getDocs(query(collection(db, 'users'), where('role', '==', 'owner'), limit(1)));
  return querySnapshot.empty ? null : querySnapshot.docs[0].id;
};

export const createOrder = async (order: CreateOrderInput) => {
  const timestamp = Date.now();
  const counterRef = doc(db, 'meta', 'orderCounter');
  let nextNumber = 1;

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    if (!snap.exists()) {
      tx.set(counterRef, { value: 1 });
      nextNumber = 1;
      return;
    }
    const current = snap.data().value ?? 0;
    nextNumber = current + 1;
    tx.update(counterRef, { value: nextNumber });
  });

  const orderRecord: OrderRecord = {
    ...order,
    orderNumber: nextNumber,
    status: 'pending',
    createdAt: timestamp,
    updatedAt: timestamp
  };

  const docRef = await addDoc(collection(db, 'orders'), orderRecord);
  await addDoc(collection(db, 'inventoryActivity'), {
    type: 'order',
    quantity: order.quantity,
    createdAt: timestamp,
    orderId: docRef.id,
    orderNumber: nextNumber,
    customerName: order.customerName
  });

  return { id: docRef.id, ...orderRecord };
};

export const updateOrder = async (orderId: string, updates: UpdateOrderInput) => {
  const payload = {
    ...updates,
    updatedAt: Date.now()
  };
  await updateDoc(doc(db, 'orders', orderId), payload);
};

export const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
  await updateDoc(doc(db, 'orders', orderId), { status, updatedAt: Date.now() });
};

export const cancelOrder = async (orderId: string) => {
  await updateOrderStatus(orderId, 'cancelled');
};

export const deleteOrder = async (orderId: string) => {
  await deleteDoc(doc(db, 'orders', orderId));
};

const mapOrders = async (ordersQuery: ReturnType<typeof query>) => {
  const querySnapshot = await getDocs(ordersQuery);
  return querySnapshot.docs.map((docSnap) => normalizeOrderRecord(docSnap.id, docSnap.data() as Partial<OrderRecord>));
};

export const fetchCustomerOrders = async (customerId: string) =>
  mapOrders(query(collection(db, 'orders'), where('customerId', '==', customerId), orderBy('createdAt', 'desc')));

export const fetchOwnerOrders = async () => mapOrders(query(collection(db, 'orders'), orderBy('createdAt', 'desc')));

export const getOrderById = async (orderId: string) => {
  const snapshot = await getDoc(doc(db, 'orders', orderId));
  return snapshot.exists() ? normalizeOrderRecord(snapshot.id, snapshot.data() as Partial<OrderRecord>) : null;
};

export const subscribeToOrder = (orderId: string, callback: (order: OrderRecord | null) => void) => {
  return onSnapshot(doc(db, 'orders', orderId), (snapshot) => {
    if (!snapshot.exists()) {
      callback(null);
      return;
    }
    callback(normalizeOrderRecord(snapshot.id, snapshot.data() as Partial<OrderRecord>));
  });
};

export const fetchPendingCustomers = async () => {
  const querySnapshot = await getDocs(
    query(collection(db, 'users'), where('role', '==', 'customer'), where('approved', '==', false))
  );
  return querySnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as UserProfileData) }));
};

export const fetchCustomers = async () => {
  const querySnapshot = await getDocs(query(collection(db, 'users'), where('role', '==', 'customer')));
  return querySnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as UserProfileData) }));
};

export const approveCustomer = async (userId: string) => {
  await updateDoc(doc(db, 'users', userId), { approved: true });
};

export const fetchInventorySummary = async (): Promise<InventorySummary> => {
  const snapshot = await getDoc(doc(db, 'inventory', 'summary'));
  if (snapshot.exists()) {
    return snapshot.data() as InventorySummary;
  }

  const defaults: InventorySummary = {
    openingStock: 100,
    restockedCans: 0,
    soldCans: 0,
    purchasePrice: 12,
    sellPrice: 20
  };
  await setDoc(doc(db, 'inventory', 'summary'), defaults);
  return defaults;
};

export const updateInventorySummary = async (updates: Partial<InventorySummary>) => {
  await setDoc(doc(db, 'inventory', 'summary'), updates, { merge: true });
};

export const addInventoryActivity = async (activity: Omit<InventoryActivity, 'id'>) => {
  const docRef = await addDoc(collection(db, 'inventoryActivity'), activity);
  return { id: docRef.id, ...activity };
};

export const fetchInventoryActivity = async () => {
  const querySnapshot = await getDocs(query(collection(db, 'inventoryActivity'), orderBy('createdAt', 'desc')));
  return querySnapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as InventoryActivity)
  }));
};

export { auth };
