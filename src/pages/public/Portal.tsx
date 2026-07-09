import React, { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/DataContext';
import { Button, Dialog } from '../../components/ui';
import { Printer, Download, CreditCard, ShieldCheck } from 'lucide-react';
import { InvoiceDocument } from '../../components/InvoiceDocument';
import { formatCurrency } from '../../lib/utils';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';

export default function Portal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateRecord } = useAppStore();
  const [payModal, setPayModal] = React.useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
     if (id) {
        const invoice = data.invoices.find(i => i.id === id);
        if (invoice && invoice.status === 'Sent') {
           updateRecord('invoices', id, { status: 'Viewed' });
        }
     }
  }, [id, data.invoices]);

  const invoice = data.invoices.find(i => i.id === id);
  if (!invoice) return <div className="min-h-screen text-white bg-neutral-950 flex items-center justify-center">Invoice not found or invalid link.</div>;

  const customer = data.customers.find(c => c.id === invoice.customerId);
  const job = data.jobs.find(j => j.id === invoice.jobId);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    try {
      toast.loading('Generating PDF...', { id: 'pdf-toast' });
      const canvas = await html2canvas(printRef.current, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${invoice.invoiceNumber}.pdf`);
      toast.success('Invoice downloaded successfully!', { id: 'pdf-toast' });
    } catch (error) {
      toast.error('Failed to generate PDF', { id: 'pdf-toast' });
    }
  };

  const handlePay = () => {
     updateRecord('invoices', invoice.id, { status: 'Paid', paymentMethod: 'Card' });
     toast.success('Payment successfully processed!');
     setPayModal(false);
  };

  return (
    <div className="min-h-screen bg-neutral-100 py-10 relative">
       {/* Background subtle pattern */}
       <div className="absolute inset-0 bg-grid-slate-200 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] -z-10 bg-[length:20px_20px]"></div>

       <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between mb-8 pb-4 border-b border-neutral-300 dont-print">
             <div>
                <h1 className="text-2xl font-bold text-neutral-900">Customer Portal</h1>
                <p className="text-neutral-500">Invoice {invoice.invoiceNumber}</p>
             </div>
             
             <div className="flex space-x-3 mt-4 sm:mt-0">
                 <Button variant="outline" className="bg-white text-neutral-800 border-neutral-300 hover:bg-neutral-50" onClick={handlePrint}>
                     <Printer className="h-4 w-4 mr-2" />
                     Print
                 </Button>
                 <Button variant="outline" className="bg-white text-neutral-800 border-neutral-300 hover:bg-neutral-50" onClick={handleDownloadPDF}>
                     <Download className="h-4 w-4 mr-2" />
                     Download PDF
                 </Button>
                 {invoice.status !== 'Paid' && (
                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white" onClick={() => setPayModal(true)}>
                        <CreditCard className="h-4 w-4 mr-2" />
                        Pay Invoice
                    </Button>
                 )}
                 {invoice.status === 'Paid' && (
                    <div className="flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-lg font-semibold">
                       <ShieldCheck className="h-5 w-5 mr-2" />
                       Paid in Full
                    </div>
                 )}
             </div>
          </div>

          <div className="shadow-2xl rounded-xl overflow-hidden print:shadow-none bg-white" ref={printRef}>
             <style type="text/css" media="print">
                {`
                   @page { size: auto;  margin: 0mm; }
                   body { background: white; }
                   .dont-print { display: none; }
                   #root { background: white; padding: 0; }
                   .min-h-screen { min-height: auto; padding: 0; }
                `}
             </style>
             <InvoiceDocument invoice={invoice as any} customer={customer} job={job} />
          </div>
       </div>

       <Dialog isOpen={payModal} onClose={() => setPayModal(false)} title="Secure Payment">
          <div className="space-y-6">
             <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg text-center">
                <p className="text-sm text-indigo-800 font-medium uppercase tracking-wider mb-1">Amount Due</p>
                <p className="text-4xl font-black text-indigo-900">{formatCurrency(invoice.total || invoice.amount || 0)}</p>
             </div>
             
             <div className="space-y-4">
                <div className="bg-white p-4 rounded border border-neutral-200">
                   <div className="flex justify-between items-center mb-4">
                      <span className="font-semibold text-neutral-800">Credit Card</span>
                      <ShieldCheck className="text-green-500 w-5 h-5" />
                   </div>
                   <div className="space-y-3">
                      <div>
                         <label className="text-xs font-semibold text-neutral-600 uppercase mb-1 block">Card Number</label>
                         <input type="text" placeholder="**** **** **** ****" className="w-full border border-neutral-300 rounded px-3 py-2 text-neutral-800" disabled />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                         <div>
                            <label className="text-xs font-semibold text-neutral-600 uppercase mb-1 block">Expiration</label>
                            <input type="text" placeholder="MM/YY" className="w-full border border-neutral-300 rounded px-3 py-2 text-neutral-800" disabled />
                         </div>
                         <div>
                            <label className="text-xs font-semibold text-neutral-600 uppercase mb-1 block">CVC</label>
                            <input type="text" placeholder="***" className="w-full border border-neutral-300 rounded px-3 py-2 text-neutral-800" disabled />
                         </div>
                      </div>
                   </div>
                   <div className="text-xs text-neutral-500 text-center mt-4">
                      This is a simulated payment gateway. Clicking "Pay" will mark the invoice as paid in the demo.
                   </div>
                </div>
             </div>

             <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200">
                <Button variant="outline" className="text-neutral-600 border-neutral-300" onClick={() => setPayModal(false)}>Cancel</Button>
                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white" onClick={handlePay}>
                   <CreditCard className="w-4 h-4 mr-2" />
                   Process Payment
                </Button>
             </div>
          </div>
       </Dialog>
    </div>
  );
}
