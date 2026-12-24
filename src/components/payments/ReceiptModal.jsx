import React from 'react';
import { X, Printer, Download, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function ReceiptModal({ isOpen, onClose, receipt }) {
  if (!isOpen || !receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto print:max-h-none print:m-0 print:border-none print:shadow-none">
        
        {/* Modal Controls (Sticky Top, Hidden in Print) */}
        <div className="p-3.5 sm:p-4 bg-white border-b border-blue-200 flex items-center justify-between shrink-0 print:hidden">
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">
            Official E-Receipt • {receipt.receiptNumber}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Receipt Body (Scrollable so top-to-bottom is always accessible) */}
        <div className="p-5 sm:p-7 space-y-4 overflow-y-auto flex-1 print:overflow-visible print:p-4 text-slate-800">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-blue-200">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <img
                  src="/stackqueue-logo.png"
                  alt="STACK QUEUE"
                  className="h-9 w-auto object-contain"
                />
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  STACK QUEUE LMS
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Education & Technology Innovation Academy • Accounts & Finance
              </p>
            </div>

            <div className="text-right sm:text-right">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-white text-emerald-800 border border-emerald-200 font-mono">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                VERIFIED PAYMENT
              </span>
              <div className="text-xs font-mono font-bold text-purple-900 mt-1">
                Receipt #{receipt.receiptNumber}
              </div>
              <div className="text-[11px] text-slate-400">
                Date: {new Date(receipt.paymentDate || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
            </div>
          </div>

          {/* Student & Program Details */}
          <div className="grid grid-cols-2 gap-4 text-xs bg-white p-4 rounded-2xl border border-slate-200">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 font-mono">Received From</span>
              <div className="font-bold text-sm text-slate-900">{receipt.studentName}</div>
              <div className="font-mono text-slate-600">ID: {receipt.studentCode}</div>
              {receipt.studentEmail && <div className="text-slate-500">{receipt.studentEmail}</div>}
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 font-mono">Academic Enrollment</span>
              <div className="font-bold text-sm text-slate-900">{receipt.programName}</div>
              <div className="text-slate-600 font-medium">Category: {receipt.category}</div>
              <div className="font-mono text-slate-500">Ref: {receipt.paymentReference}</div>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="border border-blue-200 rounded-2xl overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-white border-b border-blue-200 text-purple-900 font-mono uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Payment Method</th>
                  <th className="py-2.5 px-4 text-right">Amount Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                <tr>
                  <td className="py-3 px-4">
                    <strong className="text-slate-900 font-bold block">{receipt.programName} – Monthly Installment</strong>
                    <span className="text-[11px] text-slate-500">Allocated to course principal fee balance</span>
                  </td>
                  <td className="py-3 px-4 font-mono">{receipt.paymentMethod || 'UPI'}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{Number(receipt.principalAmount || receipt.amountReceived).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-white border-t border-blue-200 font-bold">
                <tr>
                  <td colSpan={2} className="py-3 px-4 text-right uppercase font-mono text-[11px] text-slate-700">
                    Total Amount Received:
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-sm text-purple-900 font-black">
                    ₹{Number(receipt.amountReceived).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Balance Statement */}
          {(() => {
            const currentPaid = Number(receipt.amountReceived || receipt.principalAmount || 0);
            const prevBal = Number(receipt.previousBalance || 0);
            const remBal = Number(receipt.remainingPrincipal || 0);
            const totalCourseFee = Number(receipt.totalCourseFee || (prevBal + Number(receipt.previousVerifiedPayments || 0)) || (remBal + Number(receipt.totalAmountPaid || currentPaid)));
            const prevVerified = receipt.previousVerifiedPayments !== undefined && receipt.previousVerifiedPayments !== null
              ? Number(receipt.previousVerifiedPayments)
              : Math.max(0, totalCourseFee - prevBal);
            const totalPaidAll = receipt.totalAmountPaid !== undefined && receipt.totalAmountPaid !== null
              ? Number(receipt.totalAmountPaid)
              : (prevVerified + currentPaid);

            return (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-white rounded-2xl border border-slate-200 text-xs font-mono">
                <div>
                  <span className="text-slate-400 text-[10px] block">Total Course Fee</span>
                  <strong className="text-slate-800">₹{totalCourseFee.toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Previous Verified Payments</span>
                  <strong className="text-slate-700">₹{prevVerified.toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Current Payment</span>
                  <strong className="text-purple-800">₹{currentPaid.toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Total Amount Paid</span>
                  <strong className="text-emerald-700">₹{totalPaidAll.toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Remaining Principal</span>
                  <strong className="text-blue-800">₹{remBal.toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Next Due Date</span>
                  <span className="text-slate-700 font-semibold">
                    {remBal <= 0 ? 'Paid in Full' : (receipt.nextDueDate ? new Date(receipt.nextDueDate).toLocaleDateString() : '—')}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Footer Sign-off */}
          <div className="pt-4 border-t border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-400">
            <div>
              Generated electronically by {receipt.issuedBy || 'STACK QUEUE LMS Accounts Division'}.
            </div>
            <div className="flex items-center gap-1.5 text-blue-800 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Tamper-evident record authenticated in LMS database.</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
