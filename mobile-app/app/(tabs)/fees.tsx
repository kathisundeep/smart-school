import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface FeeItem {
  id: number;
  category: string;
  amount: number;
  dueDate: string;
  status: string;
  paidAmount: number;
  paidDate: string | null;
}

interface FeeSummary {
  totalFees: number;
  totalPaid: number;
  totalPending: number;
}

interface PaymentTransaction {
  id: number;
  transactionId: string;
  amount: number;
  paymentMethod: string;
  status: string;
  date: string;
  receiptNumber: string | null;
  description: string;
}

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', icon: '📱', description: 'GPay, PhonePe, Paytm' },
  { id: 'card', label: 'Card', icon: '💳', description: 'Credit/Debit Card' },
  { id: 'netbanking', label: 'Net Banking', icon: '🏦', description: 'All major banks' },
];

export default function Fees() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [feeItems, setFeeItems] = useState<FeeItem[]>([]);
  const [summary, setSummary] = useState<FeeSummary>({ totalFees: 0, totalPaid: 0, totalPending: 0 });
  const [paymentHistory, setPaymentHistory] = useState<PaymentTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedFees, setSelectedFees] = useState<FeeItem[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState<any>(null);

  const loadData = async () => {
    try {
      const studentId = user?.children?.[0] || user?.id || 'student-1';
      const [feesData, historyData] = await Promise.all([
        MockApiService.getStudentFees(studentId),
        MockApiService.getPaymentHistory(studentId),
      ]);
      setFeeItems(feesData.feeItems);
      setSummary(feesData.summary);
      setPaymentHistory(historyData);
    } catch (error) {
      console.error('Failed to load fees:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
      case 'success': return theme.success;
      case 'pending': return theme.warning;
      case 'overdue':
      case 'failed': return theme.error || '#ef4444';
      default: return theme.text;
    }
  };

  const handlePayNow = (fees: FeeItem[]) => {
    setSelectedFees(fees);
    setSelectedPaymentMethod('');
    setShowPaymentModal(true);
  };

  const handleProcessPayment = async () => {
    if (!selectedPaymentMethod) {
      Alert.alert('Select Payment Method', 'Please select a payment method to continue.');
      return;
    }

    setIsProcessing(true);
    try {
      const totalAmount = selectedFees.reduce((sum, fee) => sum + fee.amount, 0);
      const result = await MockApiService.initiatePayment(
        selectedFees.map(f => f.id),
        selectedPaymentMethod,
        totalAmount
      );
      setPaymentResult(result);
      setShowPaymentModal(false);
      setShowReceiptModal(true);
      loadData(); // Reload fees data
    } catch (error: any) {
      Alert.alert('Payment Failed', error.message || 'Payment could not be processed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const renderPaymentMethodCard = (method: typeof PAYMENT_METHODS[0]) => (
    <TouchableOpacity
      key={method.id}
      style={[
        styles.paymentMethodCard,
        {
          backgroundColor: selectedPaymentMethod === method.id ? theme.primary + '15' : theme.card,
          borderColor: selectedPaymentMethod === method.id ? theme.primary : theme.border,
        }
      ]}
      onPress={() => setSelectedPaymentMethod(method.id)}
    >
      <Text style={styles.paymentMethodIcon}>{method.icon}</Text>
      <View style={styles.paymentMethodInfo}>
        <Text style={[styles.paymentMethodLabel, { color: theme.text }]}>{method.label}</Text>
        <Text style={[styles.paymentMethodDesc, { color: theme.textSecondary }]}>{method.description}</Text>
      </View>
      <View style={[
        styles.radioButton,
        { borderColor: selectedPaymentMethod === method.id ? theme.primary : theme.border }
      ]}>
        {selectedPaymentMethod === method.id && (
          <View style={[styles.radioButtonInner, { backgroundColor: theme.primary }]} />
        )}
      </View>
    </TouchableOpacity>
  );

  const renderPaymentModal = () => (
    <Modal
      visible={showPaymentModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowPaymentModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Payment</Text>
            <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
              <Text style={[styles.closeButton, { color: theme.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {/* Fee Summary */}
            <View style={[styles.feeSummaryCard, { backgroundColor: theme.background }]}>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Paying For</Text>
              {selectedFees.map(fee => (
                <View key={fee.id} style={styles.feeLineItem}>
                  <Text style={[styles.feeLineName, { color: theme.text }]}>{fee.category}</Text>
                  <Text style={[styles.feeLineAmount, { color: theme.text }]}>{formatCurrency(fee.amount)}</Text>
                </View>
              ))}
              <View style={[styles.totalLine, { borderTopColor: theme.border }]}>
                <Text style={[styles.totalLabel, { color: theme.text }]}>Total Amount</Text>
                <Text style={[styles.totalAmount, { color: theme.primary }]}>
                  {formatCurrency(selectedFees.reduce((sum, fee) => sum + fee.amount, 0))}
                </Text>
              </View>
            </View>

            {/* Payment Methods */}
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Select Payment Method</Text>
            {PAYMENT_METHODS.map(renderPaymentMethodCard)}

            {/* Disclaimer */}
            <View style={[styles.disclaimer, { backgroundColor: theme.warning + '20' }]}>
              <Text style={[styles.disclaimerText, { color: theme.warning }]}>
                ⚠️ This is a simulated payment for demo purposes. No actual transaction will occur.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.payButton, { backgroundColor: theme.primary, opacity: isProcessing ? 0.7 : 1 }]}
              onPress={handleProcessPayment}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <View style={styles.processingContainer}>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={styles.payButtonText}>  Processing...</Text>
                </View>
              ) : (
                <Text style={styles.payButtonText}>
                  Pay {formatCurrency(selectedFees.reduce((sum, fee) => sum + fee.amount, 0))}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderReceiptModal = () => (
    <Modal
      visible={showReceiptModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowReceiptModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.receiptContent, { backgroundColor: theme.card }]}>
          {paymentResult && (
            <>
              <View style={[styles.successIcon, { backgroundColor: theme.success + '20' }]}>
                <Text style={styles.successIconText}>✓</Text>
              </View>
              <Text style={[styles.successTitle, { color: theme.success }]}>Payment Successful!</Text>
              <Text style={[styles.receiptAmount, { color: theme.text }]}>
                {formatCurrency(paymentResult.amount)}
              </Text>

              <View style={[styles.receiptDetails, { backgroundColor: theme.background }]}>
                <View style={styles.receiptRow}>
                  <Text style={[styles.receiptLabel, { color: theme.textSecondary }]}>Transaction ID</Text>
                  <Text style={[styles.receiptValue, { color: theme.text }]}>{paymentResult.transactionId}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={[styles.receiptLabel, { color: theme.textSecondary }]}>Receipt No.</Text>
                  <Text style={[styles.receiptValue, { color: theme.text }]}>{paymentResult.receiptNumber}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={[styles.receiptLabel, { color: theme.textSecondary }]}>Payment Method</Text>
                  <Text style={[styles.receiptValue, { color: theme.text }]}>
                    {PAYMENT_METHODS.find(m => m.id === paymentResult.paymentMethod)?.label || paymentResult.paymentMethod}
                  </Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={[styles.receiptLabel, { color: theme.textSecondary }]}>Date & Time</Text>
                  <Text style={[styles.receiptValue, { color: theme.text }]}>
                    {new Date(paymentResult.timestamp).toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.doneButton, { backgroundColor: theme.primary }]}
                onPress={() => {
                  setShowReceiptModal(false);
                  setPaymentResult(null);
                }}
              >
                <Text style={styles.doneButtonText}>Done</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  const renderHistoryModal = () => (
    <Modal
      visible={showHistoryModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowHistoryModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Payment History</Text>
            <TouchableOpacity onPress={() => setShowHistoryModal(false)}>
              <Text style={[styles.closeButton, { color: theme.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {paymentHistory.length === 0 ? (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyIcon}>📋</Text>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No payment history</Text>
              </View>
            ) : (
              paymentHistory.map(transaction => (
                <View key={transaction.id} style={[styles.transactionCard, { backgroundColor: theme.background }]}>
                  <View style={styles.transactionHeader}>
                    <Text style={[styles.transactionDesc, { color: theme.text }]}>{transaction.description}</Text>
                    <View style={[styles.transactionStatusBadge, { backgroundColor: getStatusColor(transaction.status) + '20' }]}>
                      <Text style={[styles.transactionStatusText, { color: getStatusColor(transaction.status) }]}>
                        {transaction.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.transactionAmount, { color: theme.text }]}>
                    {formatCurrency(transaction.amount)}
                  </Text>
                  <View style={styles.transactionMeta}>
                    <Text style={[styles.transactionMetaText, { color: theme.textSecondary }]}>
                      {formatDate(transaction.date)} • {transaction.paymentMethod}
                    </Text>
                    {transaction.receiptNumber && (
                      <Text style={[styles.transactionMetaText, { color: theme.textSecondary }]}>
                        Receipt: {transaction.receiptNumber}
                      </Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading fees...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderFeesContent = () => {
    if (user?.role === 'parent' || user?.role === 'student') {
      const paidItems = feeItems.filter(f => f.status === 'paid');
      const pendingItems = feeItems.filter(f => f.status !== 'paid');

      return (
        <View>
          {/* Summary Card */}
          <View style={[styles.summaryCard, { backgroundColor: theme.card }]}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: theme.primary }]}>
                  {formatCurrency(summary.totalFees)}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total Fees</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: theme.success }]}>
                  {formatCurrency(summary.totalPaid)}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Paid</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: theme.warning }]}>
                  {formatCurrency(summary.totalPending)}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Pending</Text>
              </View>
            </View>
          </View>

          {/* Payment History Button */}
          <TouchableOpacity
            style={[styles.historyButton, { borderColor: theme.primary }]}
            onPress={() => setShowHistoryModal(true)}
          >
            <Text style={[styles.historyButtonText, { color: theme.primary }]}>📋 View Payment History</Text>
          </TouchableOpacity>

          {/* Pending Fees */}
          {pendingItems.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Pending Fees ({pendingItems.length})
              </Text>
              <View style={[styles.card, { backgroundColor: theme.card }]}>
                {pendingItems.map((item, index) => (
                  <View
                    key={item.id}
                    style={[
                      styles.feeRow,
                      index === pendingItems.length - 1 && styles.lastRow,
                    ]}
                  >
                    <View style={styles.feeInfo}>
                      <Text style={[styles.feeLabel, { color: theme.text }]}>{item.category}</Text>
                      <Text style={[styles.feeDueDate, { color: theme.textSecondary }]}>
                        Due: {formatDate(item.dueDate)}
                      </Text>
                    </View>
                    <View style={styles.feeAmountContainer}>
                      <Text style={[styles.feeAmount, { color: getStatusColor(item.status) }]}>
                        {formatCurrency(item.amount)}
                      </Text>
                      <TouchableOpacity
                        style={[styles.payNowButton, { backgroundColor: theme.primary }]}
                        onPress={() => handlePayNow([item])}
                      >
                        <Text style={styles.payNowText}>Pay</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.primary }]}
                onPress={() => handlePayNow(pendingItems)}
              >
                <Text style={styles.buttonText}>Pay All {formatCurrency(summary.totalPending)}</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Paid Fees */}
          {paidItems.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Paid Fees ({paidItems.length})
              </Text>
              <View style={[styles.card, { backgroundColor: theme.card }]}>
                {paidItems.map((item, index) => (
                  <View
                    key={item.id}
                    style={[
                      styles.feeRow,
                      index === paidItems.length - 1 && styles.lastRow,
                    ]}
                  >
                    <View style={styles.feeInfo}>
                      <Text style={[styles.feeLabel, { color: theme.text }]}>{item.category}</Text>
                      <Text style={[styles.feeDueDate, { color: theme.textSecondary }]}>
                        Paid: {item.paidDate ? formatDate(item.paidDate) : 'N/A'}
                      </Text>
                    </View>
                    <View style={styles.feeAmountContainer}>
                      <Text style={[styles.feeAmount, { color: theme.success }]}>
                        {formatCurrency(item.amount)}
                      </Text>
                      <Text style={[styles.feeStatus, { color: theme.success }]}>PAID</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* No fees message */}
          {feeItems.length === 0 && (
            <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No fee records found
              </Text>
            </View>
          )}
        </View>
      );
    } else {
      return (
        <View>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Fee Management
          </Text>
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Outstanding Fees
            </Text>
            <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>
              Total pending: ₹2,45,000 across 45 students
            </Text>
          </View>
          <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]}>
            <Text style={styles.buttonText}>Generate Fee Reports</Text>
          </TouchableOpacity>
        </View>
      );
    }
  };

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('fees')}
        </Text>
      </View>
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
      >
        {renderFeesContent()}
      </ScrollView>

      {renderPaymentModal()}
      {renderReceiptModal()}
      {renderHistoryModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 20,
  },
  summaryCard: {
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
  },
  historyButton: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 15,
  },
  historyButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
  },
  cardSubtitle: {
    fontSize: 14,
  },
  button: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  feeInfo: {
    flex: 1,
  },
  feeLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  feeDueDate: {
    fontSize: 12,
  },
  feeAmountContainer: {
    alignItems: 'flex-end',
  },
  feeAmount: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  feeStatus: {
    fontSize: 10,
    fontWeight: '600',
  },
  payNowButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  payNowText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  feeSummaryCard: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },
  feeLineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  feeLineName: {
    fontSize: 14,
  },
  feeLineAmount: {
    fontSize: 14,
    fontWeight: '500',
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  paymentMethodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  paymentMethodIcon: {
    fontSize: 28,
    marginRight: 15,
  },
  paymentMethodInfo: {
    flex: 1,
  },
  paymentMethodLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  paymentMethodDesc: {
    fontSize: 13,
    marginTop: 2,
  },
  radioButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  disclaimer: {
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  disclaimerText: {
    fontSize: 12,
    textAlign: 'center',
  },
  payButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  payButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  receiptContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 30,
    alignItems: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successIconText: {
    fontSize: 40,
    color: '#10b981',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  receiptAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  receiptDetails: {
    width: '100%',
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  receiptLabel: {
    fontSize: 14,
  },
  receiptValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  doneButton: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyHistory: {
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  transactionCard: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  transactionDesc: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
    marginRight: 10,
  },
  transactionStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  transactionStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  transactionAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  transactionMeta: {
    gap: 2,
  },
  transactionMetaText: {
    fontSize: 12,
  },
});
