import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAppStore } from '../../store/DataContext';
import { Button, Card, CardContent } from '../../components/ui';
import { formatCurrency } from '../../lib/utils';
import { CheckCircle2, XCircle, FileDown, Check, Mountain } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { supabase, isSupabasePlaceholder } from '../../lib/supabase';

export default function SharedEstimate() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { data, approveEstimate, rejectEstimate } = useAppStore();
  const [localEstimate, setLocalEstimate] = useState<any>(null);

useEffect(() => {
    // Agar already approved/rejected hai to override mat karo
    if (localEstimate?.status === 'Approved' || localEstimate?.status === 'Rejected') return;
    
    let est = data.estimates.find((e) => e.id === id);
    if (!est) {
      const dataQuery = searchParams.get('data');
      if (dataQuery) {
        try {
          const decodedString = decodeURIComponent(escape(atob(dataQuery)));
          est = JSON.parse(decodedString);
        } catch (err) {}
      }
    }
    setLocalEstimate(est);
  }, [id, data.estimates, searchParams]);

  useEffect(() => {
    if (localEstimate && data?.settings?.companyName) {
      document.title = `${data.settings.companyName} - Estimate ${localEstimate.estimateNumber || ''}`;
    }
  }, [localEstimate, data?.settings?.companyName]);

  useEffect(() => {
    if (searchParams.get('print') === 'true' && localEstimate) {
      setTimeout(() => {
        window.print();
      }, 500);
    }
  }, [searchParams, localEstimate]);

  const [isProcessing, setIsProcessing] = useState(false);

  if (!localEstimate) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-bold text-white mb-2">Estimate Not Found</h2>
        <p className="text-neutral-400">The estimate link you followed is invalid or has expired.</p>
      </div>
    );
  }

const handleApprove = async () => {
  setIsProcessing(true);
  try {
    const targetId = localEstimate?.id;
    if (!targetId) throw new Error("Missing estimate ID");

    const res = await fetch(
      "https://fshnlxstoqssuperkdvn.supabase.co/functions/v1/approve-estimate",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimateId: targetId, action: "approve" }),
      }
    );

    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Server error");

    setLocalEstimate({ ...localEstimate, status: "Approved" });
    toast.success("Estimate Approved");
  } catch (e: any) {
    toast.error(e.message || "Failed to approve");
  } finally {
    setIsProcessing(false);
  }
};

const handleReject = async () => {
  setIsProcessing(true);
  try {
    const targetId = localEstimate?.id;
    if (!targetId) throw new Error("Missing estimate ID");

    const res = await fetch(
      "https://fshnlxstoqssuperkdvn.supabase.co/functions/v1/approve-estimate",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimateId: targetId, action: "reject" }),
      }
    );

    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Server error");

    setLocalEstimate({ ...localEstimate, status: "Rejected" });
    toast.success("Estimate Rejected");
  } catch (e: any) {
    toast.error(e.message || "Failed to reject");
  } finally {
    setIsProcessing(false);
  }
};

  const estimate = localEstimate;

  return (
    <div className="min-h-screen bg-white text-neutral-900 pb-20">
      <div className="max-w-4xl mx-auto p-4 sm:p-8">
        
        {/* Actions Header Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-8 bg-neutral-100 p-4 rounded-xl">
          <div className="mb-4 sm:mb-0">
             <p className="text-sm text-neutral-500">Estimate Status</p>
             <div className="flex items-center mt-1">
                {estimate.status === 'Approved' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <Check className="w-3 h-3 mr-1" /> Approved
                  </span>
                ) : estimate.status === 'Rejected' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    <XCircle className="w-3 h-3 mr-1" /> Rejected
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    Awaiting Review
                  </span>
                )}
             </div>
          </div>
          <div className="flex space-x-3 w-full sm:w-auto">
             <Button variant="outline" className="w-full sm:w-auto border-neutral-300 text-neutral-700 hover:bg-neutral-200" onClick={() => window.print()}>
               <FileDown className="w-4 h-4 mr-2" /> Download PDF
             </Button>
          </div>
        </div>

        {/* Branding & Info */}
        <div className="flex justify-between items-start mb-12">
            <div className="flex flex-col space-y-2">
                <div className="flex items-center space-x-2">
                    {data.settings.companyLogo ? (
                        <img src={data.settings.companyLogo} alt="Logo" className="h-8 object-contain" />
                    ) : (
                        <div className="p-2 rounded-lg" style={{ backgroundColor: data.settings.primaryColor || '#dc2626' }}>
                            <Mountain className="h-6 w-6 text-white" />
                        </div>
                    )}
                    <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-neutral-800 to-neutral-600">
                        {data.settings.companyName || 'JunkFlow'}
                    </span>
                </div>
                <div className="text-neutral-500 text-sm mt-4">
                   <p>{data.settings.streetAddress || '123 Main Street'}</p>
                   <p>{data.settings.city || 'San Francisco'}, {data.settings.state || 'CA'} {data.settings.zipCode || '94105'}</p>
                   <p>{data.settings.businessEmail || 'support@junkflow.com'}</p>
                   <p>{data.settings.businessPhone || '(555) 123-4567'}</p>
                </div>
            </div>
            <div className="text-right">
                <h1 className="text-4xl font-bold text-neutral-900 tracking-tight">ESTIMATE</h1>
                <p className="text-lg text-neutral-500 mt-1">{estimate.estimateNumber}</p>
                
                <div className="mt-6 space-y-1">
                   <p className="text-sm"><span className="text-neutral-500 w-24 inline-block">Date Issued:</span> <span className="font-medium">{estimate.createdAt ? format(parseISO(estimate.createdAt), 'MMM d, yyyy') : 'N/A'}</span></p>
                   <p className="text-sm"><span className="text-neutral-500 w-24 inline-block">Valid Until:</span> <span className="font-medium">{estimate.expirationDate ? format(parseISO(estimate.expirationDate), 'MMM d, yyyy') : 'N/A'}</span></p>
                </div>
            </div>
        </div>

        {/* Customer Details */}
        <div className="mb-12">
           <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-3">Estimate For:</h3>
           <div className="text-neutral-800">
               <p className="font-semibold text-lg">{estimate.customerName || 'Unknown Customer'}</p>
               {estimate.customerAddress && <p>{estimate.customerAddress}</p>}
               {estimate.customerPhone && <p>{estimate.customerPhone}</p>}
               {estimate.customerEmail && <p>{estimate.customerEmail}</p>}
           </div>
        </div>

        {/* Line Items */}
        <div className="mb-8 overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap min-w-[600px]">
                <thead className="bg-neutral-100 border-y border-neutral-200 text-neutral-600">
                <tr>
                    <th className="px-4 py-3 font-medium rounded-tl-lg">Service</th>
                    <th className="px-4 py-3 font-medium text-right">Qty</th>
                    <th className="px-4 py-3 font-medium text-right">Unit Price</th>
                    <th className="px-4 py-3 font-medium text-right rounded-tr-lg">Total</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                {estimate.items && estimate.items.length > 0 ? (
                    estimate.items.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50">
                        <td className="px-4 py-4 text-neutral-800 whitespace-normal min-w-[200px]">{item.name}</td>
                        <td className="px-4 py-4 text-right text-neutral-600">{item.quantity}</td>
                        <td className="px-4 py-4 text-right text-neutral-600">{formatCurrency(item.unitPrice)}</td>
                        <td className="px-4 py-4 text-right font-medium text-neutral-900">{formatCurrency(item.total ?? (Number(item.quantity) * Number(item.unitPrice)))}</td>
                    </tr>
                    ))
                ) : (
                    <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">
                        Legacy Estimate Format: {estimate.services?.join(', ') || 'No Services Listed'}
                    </td>
                    </tr>
                )}
                </tbody>
            </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end mb-12">
            <div className="w-full sm:w-80 space-y-3 bg-neutral-50 p-6 rounded-xl border border-neutral-100">
                <div className="flex justify-between text-sm">
                    <span className="text-neutral-500">Subtotal</span>
                    <span className="text-neutral-900 font-medium">{formatCurrency(estimate.subtotal || estimate.price)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-neutral-500">Tax</span>
                    <span className="text-neutral-900 font-medium">{formatCurrency(estimate.tax || 0)}</span>
                </div>
                <div className="flex justify-between text-xl font-bold border-t border-neutral-200 pt-4 mt-2">
                    <span className="text-neutral-900">Total</span>
                    <span className="text-green-600">{formatCurrency(estimate.price || estimate.subtotal || 0)}</span>
                </div>
            </div>
        </div>

        {/* Notes */}
        {estimate.notes && (
            <div className="mb-12 border-l-4 border-neutral-200 pl-4">
                <h4 className="font-semibold text-neutral-800 mb-2">Terms & Notes:</h4>
                <p className="text-neutral-600 text-sm whitespace-pre-wrap">{estimate.notes}</p>
            </div>
        )}

        {/* Approval Actions */}
        {(estimate.status === 'Draft' || estimate.status === 'Sent' || estimate.status === 'Awaiting Review' || estimate.status === 'Pending') && (
            <div className="flex flex-col sm:flex-row justify-center gap-4 mt-16 pt-8 border-t border-neutral-200">
                <button 
                  onClick={handleReject}
                  disabled={isProcessing}
                  className="px-8 py-4 rounded-xl border-2 border-red-200 text-red-600 font-semibold hover:bg-red-50 transition-colors flex items-center justify-center disabled:opacity-50"
                >
                    <XCircle className="w-5 h-5 mr-2" />
                    Decline Estimate
                </button>
                <button 
                  onClick={handleApprove}
                  disabled={isProcessing}
                  className="px-8 py-4 rounded-xl bg-green-600 text-white font-semibold shadow-lg hover:bg-green-700 hover:shadow-xl transition-all transform hover:-translate-y-0.5 flex items-center justify-center disabled:opacity-50"
                >
                    <CheckCircle2 className="w-5 h-5 mr-2 text-green-200" />
                    Approve Estimate
                </button>
            </div>
        )}

        {estimate.status === 'Approved' && (
            <div className="mt-16 text-center border border-green-200 bg-green-50 p-8 rounded-2xl">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-green-900 mb-2">Estimate Approved!</h3>
                <p className="text-green-700">Thank you for your business. We will be in touch shortly to schedule your service.</p>
            </div>
        )}

        {estimate.status === 'Rejected' && (
            <div className="mt-16 text-center border border-red-200 bg-red-50 p-8 rounded-2xl">
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <XCircle className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-red-900 mb-2">Estimate Declined</h3>
                <p className="text-red-700">You have chosen to decline this estimate. Please contact us if you need a revised quote.</p>
            </div>
        )}

      </div>
    </div>
  );
}
