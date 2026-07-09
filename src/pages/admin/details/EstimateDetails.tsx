import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../../store/DataContext';
import { Card, CardContent, Button, Badge, Input, Label } from '../../../components/ui';
import { ArrowLeft, CheckCircle2, Trash, XCircle, Calendar, Send, FileDown, Link, ExternalLink, Copy } from 'lucide-react';
import { formatCurrency } from '../../../lib/utils';
import { format, parseISO } from 'date-fns';
import { DocumentLibrary } from '../../../components/documents/DocumentLibrary';
import toast from 'react-hot-toast';

export default function EstimateDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, approveEstimate, rejectEstimate, updateRecord, deleteRecord, addRecord } = useAppStore();
  const [isCopied, setIsCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const estimate = data.estimates.find(e => e.id === id);
  const [notFound, setNotFound] = useState(false);

  // If estimate is not immediately found, wait a moment before showing 'not found'
  // to allow the React context to update after navigation.
  useEffect(() => {
    if (!estimate) {
      const timer = setTimeout(() => setNotFound(true), 2000);
      return () => clearTimeout(timer);
    } else {
      setNotFound(false);
    }
  }, [estimate]);

  if (!estimate) {
    if (notFound) {
      return <div className="text-white p-6">Estimate not found</div>;
    }
    return (
      <div className="flex flex-col items-center justify-center p-12 text-neutral-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
        <p>Loading estimate details...</p>
      </div>
    );
  }

  const handleApprove = async () => {
    setIsProcessing(true);
    try {
        await approveEstimate(estimate.id);
        toast.success("Estimate Approved");
    } catch (error: any) {
        toast.error(error.message || "Failed to approve estimate");
    } finally {
        setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    setIsProcessing(true);
    try {
        await rejectEstimate(estimate.id);
        toast.success("Estimate Rejected");
    } catch (error: any) {
        toast.error(error.message || "Failed to reject estimate");
    } finally {
        setIsProcessing(false);
    }
  };

  const handleSendEstimate = () => {
    if (estimate.status === 'Draft') {
        updateRecord('estimates', estimate.id, { status: 'Sent' });
    }
  };

  const getPublicLink = () => {
    try {
        const minData = { ...estimate };
        const encodedData = btoa(unescape(encodeURIComponent(JSON.stringify(minData))));
        return `${window.location.origin}/estimate/${estimate.id}?data=${encodedData}`;
    } catch {
        return `${window.location.origin}/estimate/${estimate.id}`;
    }
  };

  const handleCopyLink = () => {
    const link = getPublicLink();
    const textArea = document.createElement("textarea");
    textArea.value = link;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      alert('Unable to copy. Please manually copy this link: ' + link);
    }
    document.body.removeChild(textArea);
  };

  const handleDelete = () => {
    deleteRecord('estimates', estimate.id);
    navigate('/admin/estimates', { replace: true });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 sm:space-x-4 mb-4">
        <div className="flex items-center w-full sm:w-auto">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/estimates')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h2 className="text-2xl font-bold ml-2">Estimate {estimate.estimateNumber}</h2>
            <Badge className="ml-4" variant={estimate.status === 'Approved' ? 'success' : estimate.status === 'Rejected' ? 'danger' : estimate.status === 'Sent' ? 'info' : 'default'}>
              {estimate.status}
            </Badge>
        </div>
        
        <div className="flex space-x-2 w-full sm:w-auto justify-end flex-wrap gap-y-2">
            <Button variant="outline" size="sm" onClick={() => window.open(`/estimate/${estimate.id}?print=true`, '_blank')}>
                <FileDown className="h-4 w-4 mr-2" /> Download PDF
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
                {isCopied ? <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> : <Link className="h-4 w-4 mr-2" />} 
                {isCopied ? "Copied" : "Share Link"}
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
                <Trash className="h-4 w-4 mr-2" /> Delete
            </Button>
            {estimate.status !== 'Approved' && estimate.status !== 'Rejected' && (
              <>
                <Button onClick={handleReject} disabled={isProcessing} variant="outline" size="sm" className="border-red-900/50 text-red-500 hover:bg-red-900/20">
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button onClick={handleApprove} disabled={isProcessing} size="sm" className="bg-green-600 hover:bg-green-700 text-white ml-2">
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve Estimate
                </Button>
              </>
            )}
            {estimate.status === 'Approved' && (
              <Button onClick={() => navigate('/admin/jobs', { state: { creatingFromEstimate: true, estimate: estimate } })} size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white ml-2">
                 <Calendar className="w-4 h-4 mr-2" />
                 Create Job
              </Button>
            )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-6">
        <Card>
          <CardContent className="p-8">
            <div className="flex justify-between items-start mb-8">
              <div>
                <p className="text-neutral-500 text-sm">Customer</p>
                <p className="font-bold text-lg text-white">{estimate.customerName || 'Unknown'}</p>
                <p className="text-neutral-400 text-sm">{estimate.customerAddress}</p>
                <p className="text-neutral-400 text-sm">{estimate.customerPhone}</p>
                <p className="text-neutral-400 text-sm">{estimate.customerEmail}</p>
              </div>
              <div className="text-right">
                <p className="text-neutral-500 text-sm">Date Issued</p>
                <p className="font-medium text-white mb-4">{estimate.createdAt ? format(parseISO(estimate.createdAt), 'MMM d, yyyy') : 'N/A'}</p>
              </div>
            </div>
            
            <div className="border-t border-neutral-800 pt-6">
              <h4 className="font-medium text-white mb-4">Line Items</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap mb-6">
                  <thead className="bg-neutral-900/50 border-y border-neutral-800 text-neutral-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Service</th>
                      <th className="px-4 py-3 font-medium text-right">Qty</th>
                      <th className="px-4 py-3 font-medium text-right">Unit Price</th>
                      <th className="px-4 py-3 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800">
                    {estimate.items && estimate.items.length > 0 ? (
                      estimate.items.map(item => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 text-neutral-300">{item.name}</td>
                          <td className="px-4 py-3 text-right text-neutral-300">{item.quantity}</td>
                          <td className="px-4 py-3 text-right text-neutral-300">{formatCurrency(item.unitPrice)}</td>
                          <td className="px-4 py-3 text-right font-medium text-white">{formatCurrency(item.total ?? (Number(item.quantity) * Number(item.unitPrice)))}</td>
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
              
              <div className="flex justify-end pt-2">
                <div className="w-full sm:w-64 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-400">Subtotal</span>
                    <span className="text-white">{formatCurrency(estimate.subtotal || estimate.price)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-400">Tax</span>
                    <span className="text-white">{formatCurrency(estimate.tax || 0)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t border-neutral-800 pt-3">
                    <span className="text-white">Total</span>
                    <span className="text-green-400">{formatCurrency(estimate.price || estimate.subtotal || 0)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
           <Card>
             <CardContent className="p-6">
                <h4 className="font-semibold text-white mb-2">Estimate Status</h4>
                <p className="text-neutral-400 text-sm mb-4">
                  This estimate is currently <strong className="text-white">{estimate.status}</strong>.
                </p>
                {estimate.status === 'Draft' || estimate.status === 'Sent' ? (
                  <div className="space-y-4">
                    <p className="text-xs text-neutral-500">
                      Awaiting customer approval. You can mark it as approved or rejected manually.
                    </p>
                    <div className="pt-4 border-t border-neutral-800">
                      <Label className="text-xs text-neutral-400 mb-2 block">Public Link</Label>
                      <div className="flex space-x-2">
                        <Input readOnly value={getPublicLink()} className="bg-neutral-900 h-9 text-sm" />
                        <Button variant="outline" size="sm" onClick={handleCopyLink}>{isCopied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}</Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-3">
                         <Button variant="secondary" size="sm" onClick={() => window.open(getPublicLink(), '_blank')} className="w-full text-xs whitespace-nowrap">
                            <ExternalLink className="w-3 h-3 mr-2" /> Open
                         </Button>
                         {estimate.status === 'Draft' ? (
                           <Button variant="primary" size="sm" onClick={handleSendEstimate} className="w-full text-xs bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap">
                              <Send className="w-3 h-3 mr-2" /> Mark as Sent
                           </Button>
                         ) : (
                           <Button variant="outline" size="sm" disabled className="w-full text-xs border-green-500/30 text-green-500 whitespace-nowrap">
                              <CheckCircle2 className="w-3 h-3 mr-2" /> Sent
                           </Button>
                         )}
                      </div>
                    </div>
                  </div>
                ) : null}
                {estimate.status === 'Approved' && (
                  <p className="text-xs text-green-500/80">
                    This estimate has been approved. You can now schedule a job for this estimate.
                  </p>
                )}
                {estimate.status === 'Rejected' && (
                  <p className="text-xs text-red-500/80">
                    This estimate was declined by the customer.
                  </p>
                )}
            </CardContent>
          </Card>

          {estimate.notes && (
            <Card>
              <CardContent className="p-6">
                <h4 className="font-semibold text-white mb-2">Activity & Notes</h4>
                <div className="bg-neutral-900 rounded-lg p-4 mt-2 border border-neutral-800">
                  <p className="text-sm text-neutral-300 whitespace-pre-wrap leading-relaxed">
                    {estimate.notes}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

        </div>
      </div>
      
      <div className="mt-8">
        <h3 className="text-xl font-bold text-white mb-4">Estimate Documents</h3>
        <DocumentLibrary estimateId={estimate.id} customerId={estimate.customerId} hideFilters />
      </div>
    </div>
  );
}
