import { Routes, Route, Navigate } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import DashboardScreen from './screens/DashboardScreen';
import DrawAmountScreen from './screens/draw/DrawAmountScreen';
import DrawTermsScreen from './screens/draw/DrawTermsScreen';
import DrawProcessingScreen from './screens/draw/DrawProcessingScreen';
import DrawSuccessScreen from './screens/draw/DrawSuccessScreen';
import RefuelAmountScreen from './screens/refuel/RefuelAmountScreen';
import RefuelTermsScreen from './screens/refuel/RefuelTermsScreen';
import RefuelSuccessScreen from './screens/refuel/RefuelSuccessScreen';
import RepayOptionsScreen from './screens/repayment/RepayOptionsScreen';
import RepayBankScreen from './screens/repayment/RepayBankScreen';
import RepayRedirectScreen from './screens/repayment/RepayRedirectScreen';
import RepayConfirmScreen from './screens/repayment/RepayConfirmScreen';
import AutoDebitPitchScreen from './screens/autodebit/AutoDebitPitchScreen';
import AutoDebitBankScreen from './screens/autodebit/AutoDebitBankScreen';
import AutoDebitConfirmScreen from './screens/autodebit/AutoDebitConfirmScreen';
import ManualTransferScreen from './screens/ManualTransferScreen';
import WalletScreen from './screens/WalletScreen';

export const CUSTOMER_ID = 1;

export default function App() {
  return (
    <div className="app-shell">
      <div className="screen">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardScreen />} />
          <Route path="/draw/amount" element={<DrawAmountScreen />} />
          <Route path="/draw/terms" element={<DrawTermsScreen />} />
          <Route path="/draw/processing" element={<DrawProcessingScreen />} />
          <Route path="/draw/success" element={<DrawSuccessScreen />} />
          <Route path="/refuel/amount" element={<RefuelAmountScreen />} />
          <Route path="/refuel/terms" element={<RefuelTermsScreen />} />
          <Route path="/refuel/success" element={<RefuelSuccessScreen />} />
          <Route path="/repay/options" element={<RepayOptionsScreen />} />
          <Route path="/repay/bank" element={<RepayBankScreen />} />
          <Route path="/repay/redirect" element={<RepayRedirectScreen />} />
          <Route path="/repay/confirm" element={<RepayConfirmScreen />} />
          <Route path="/autodebit/pitch" element={<AutoDebitPitchScreen />} />
          <Route path="/autodebit/bank" element={<AutoDebitBankScreen />} />
          <Route path="/autodebit/confirm" element={<AutoDebitConfirmScreen />} />
          <Route path="/manual-transfer" element={<ManualTransferScreen />} />
          <Route path="/wallet" element={<WalletScreen />} />
        </Routes>
      </div>
      <BottomNav />
    </div>
  );
}
