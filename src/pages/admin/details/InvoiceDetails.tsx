import React, { useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../../store/DataContext';
import { Button, Dialog } from '../../../components/ui';
import { ArrowLeft, Printer, Download, Mail, Copy, Trash, CreditCard, AlertCircle } from 'lucide-react';
import { InvoiceDocument } from '../../../components/InvoiceDocument';
import { formatCurrency } from '../../../lib/utils';
import { format, parseISO } from 'date-fns';
import { DocumentLibrary } from '../../../components/documents/DocumentLibrary';
import toast from 'react-hot-toast';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export default function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateRecord, deleteRecord, addRecord } = useAppStore();
  const [isSendOpen, setIsSendOpen] = React.useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const invoice = data.invoices.find(i => i.id === id);
  const [notFound, setNotFound] = React.useState(false);
  useEffect(() => {
    if (!invoice) {
      const timer = setTimeout(() => setNotFound(true), 2000);
      return () => clearTimeout(timer);
    } else {
      setNotFound(false);
    }
  }, [invoice]);

  if (!invoice) {
    if (notFound) {
      return <div className="text-white p-6">Invoice not found</div>;
    }
    return (
      <div className="flex flex-col items-center justify-center p-12 text-neutral-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
        <p>Loading invoice details...</p>
      </div>
    );
  }

  const customer = data.customers.find(c => c.id === invoice.customerId);
  const job = data.jobs.find(j => j.id === invoice.jobId);

  const handlePrint = () => {
    window.print();
    toast.success('Invoice printed');
  };

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    try {
      toast.loading('Generating PDF...', { id: 'pdf-toast' });
      const imgData = await toPng(printRef.current, { cacheBust: true, pixelRatio: 2 });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      
      const img = new Image();
      img.src = imgData;
      await new Promise((resolve) => {
        img.onload = resolve;
      });
      const pdfHeight = (img.height * pdfWidth) / img.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${invoice.invoiceNumber}.pdf`);
      toast.success('Invoice downloaded successfully!', { id: 'pdf-toast' });
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate PDF', { id: 'pdf-toast' });
    }
  };



  const handleDelete = () => {
     deleteRecord('invoices', invoice.id);
     toast.success('Invoice Deleted');
     navigate('/admin/invoices');
  };

  const markPaid = async () => {
     await updateRecord('invoices', invoice.id, { status: 'Paid', updatedAt: new Date().toISOString() });
     toast.success('Invoice marked as paid.');
  };

  const handleDuplicate = () => {
     const newId = `I${Date.now()}`;
     const newInvoice = {
       ...invoice,
       id: newId,
       invoiceNumber: `INV-${Date.now().toString().slice(-4)}`,
       status: 'Draft',
       createdAt: new Date().toISOString()
     };
     addRecord('invoices', newInvoice as any);
     toast.success('Invoice Duplicated');
     navigate(`/admin/invoices/${newId}`);
  };

  const handleMarkPaidClick = async () => {
     await markPaid();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col xl:flex-row items-center justify-between space-y-4 xl:space-y-0 xl:space-x-4 mb-4 dont-print">
        <div className="flex items-center w-full xl:w-auto">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/invoices')}>
             <ArrowLeft className="h-5 w-5" />
            </Button>
            <h2 className="text-2xl font-bold ml-2 flex items-center gap-3">
               Invoice {invoice.invoiceNumber}
               <span className={`text-xs px-2 py-1 rounded-full border ${
                  invoice.status === 'Paid' ? 'border-green-500 text-green-500 bg-green-500/10' :
                  invoice.status === 'Overdue' ? 'border-red-500 text-red-500 bg-red-500/10' :
                  invoice.status === 'Draft' ? 'border-neutral-500 text-neutral-500 bg-neutral-500/10' :
                  'border-yellow-500 text-yellow-500 bg-yellow-500/10'
               }`}>{invoice.status}</span>
            </h2>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto justify-end">
            <Button variant="outline" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Print
            </Button>
            <Button variant="outline" onClick={handleDownloadPDF}>
                <Download className="h-4 w-4 mr-2" />
                Download PDF
            </Button>
            <Button variant="outline" onClick={handleDuplicate}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
            </Button>
            {invoice.status !== 'Paid' && (
               <Button onClick={handleMarkPaidClick} className="bg-green-600 hover:bg-green-700 text-white border-green-600">
                   <CreditCard className="h-4 w-4 mr-2" />
                   Mark as Paid
               </Button>
            )}
            <Button variant="danger" size="icon" onClick={() => setIsDeleteOpen(true)}>
                <Trash className="h-4 w-4" />
            </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-xl overflow-hidden print:shadow-none print:m-0" ref={printRef}>
         <style type="text/css" media="print">
            {`
               @page { size: auto;  margin: 0mm; }
               body { background: white; }
               .dont-print { display: none; }
               #root { background: white; padding: 0; }
               .max-w-5xl { max-w: none; margin: 0; }
               /* Hide sidebar and header if they exist in AdminLayout during print */
               nav, header { display: none !important; }
               main { padding: 0 !important; margin: 0 !important; }
            `}
         </style>
         <InvoiceDocument invoice={invoice as any} customer={customer} job={job} />
      </div>

      <Dialog isOpen={isSendOpen} onClose={() => setIsSendOpen(false)} title="Send Invoice">
         <div className="space-y-4">
            <div className="bg-neutral-900 p-4 rounded-lg border border-neutral-800 text-sm">
               <div className="flex items-center space-x-2 mb-2">
                  <span className="text-neutral-500 w-16">To:</span>
                  <span className="text-white font-medium">{customer?.email || 'No email available'}</span>
               </div>
               <div className="flex items-center space-x-2">
                  <span className="text-neutral-500 w-16">Subject:</span>
                  <span className="text-white">Invoice {invoice.invoiceNumber} from {data.settings.companyName || 'JunkFlow'}</span>
               </div>
            </div>
            <div className="border border-neutral-800 rounded-lg p-4 bg-neutral-950">
               <p className="text-sm text-neutral-400 whitespace-pre-wrap leading-relaxed">
                  Hi {customer?.name?.split(' ')[0]},

                  Please find attached the invoice {invoice.invoiceNumber} for your recent junk removal service.
                  
                  A payment of {formatCurrency(invoice.total || invoice.amount || 0)} is due by {format(parseISO(invoice.dueDate), 'MMM d, yyyy')}.
                  
                  You can view, download, or pay this invoice securely via our customer portal by clicking the link below.

                  Best regards,
                  {data.settings.companyName || 'JunkFlow'}
               </p>
            </div>
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-neutral-800">
               <div className="flex items-center space-x-2 text-sm text-amber-500 font-medium">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>Email service (e.g. SendGrid) not configured.</span>
               </div>
               <div className="space-x-3 flex justify-end">
                  <Button variant="outline" onClick={() => setIsSendOpen(false)}>Cancel</Button>
                  <Button disabled className="bg-indigo-600 text-white opacity-50 cursor-not-allowed"><Mail className="w-4 h-4 mr-2" /> Send Email</Button>
               </div>
            </div>
         </div>
      </Dialog>

      <Dialog isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Delete Invoice">
         <div className="space-y-4">
            <p className="text-neutral-300">Are you sure you want to delete invoice {invoice.invoiceNumber}? This action cannot be undone.</p>
            <div className="flex justify-end space-x-3 pt-4 border-t border-neutral-800">
               <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
               <Button variant="danger" onClick={handleDelete}>Delete Invoice</Button>
            </div>
         </div>
      </Dialog>
      
      {!isDeleteOpen && !isSendOpen && (
       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 dont-print">
         {/* Payment Details */}
         <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6">
            <h3 className="text-lg font-bold text-white mb-4">Payment Details</h3>
            {invoice.status === 'Paid' ? (
               <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                     <span className="text-neutral-500">Status</span>
                     <span className="text-green-500 font-medium bg-green-500/10 px-2 py-1 rounded">Paid in Full</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                     <span className="text-neutral-500">Payment Date</span>
                     <span className="text-neutral-200">{format(parseISO(invoice.updatedAt), 'MMM d, yyyy h:mm a')}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                     <span className="text-neutral-500">Payment Method</span>
                     <span className="text-neutral-200">{invoice.paymentMethod || 'Manual Entry'}</span>
                  </div>
                  {invoice.internalNotes && (
                    <div className="pt-3 border-t border-neutral-800 mt-3">
                        <span className="text-neutral-500 text-xs uppercase font-bold tracking-wider mb-1 block">Internal Notes</span>
                        <p className="text-sm text-neutral-300">{invoice.internalNotes}</p>
                    </div>
                  )}
               </div>
            ) : (
               <div className="text-neutral-500 text-sm h-full flex flex-col items-center justify-center py-6">
                  <CreditCard className="w-8 h-8 mb-2 opacity-50" />
                  No payment recorded yet.
               </div>
            )}
         </div>

         {/* Timeline */}
         <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6">
            <h3 className="text-lg font-bold text-white mb-4">Timeline</h3>
            <div className="space-y-4">
               <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                     <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                     <div className="w-px h-full bg-neutral-800 my-1"></div>
                  </div>
                  <div className="pb-4">
                     <p className="text-sm font-medium text-white">Invoice Created</p>
                     <p className="text-xs text-neutral-500">{format(parseISO(invoice.createdAt), 'MMM d, yyyy h:mm a')} by System</p>
                  </div>
               </div>
               
               {['Sent', 'Viewed', 'Partially Paid', 'Paid'].includes(invoice.status) && (
                  <div className="flex gap-4">
                     <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-indigo-500"></div>
                        <div className="w-px h-full bg-neutral-800 my-1"></div>
                     </div>
                     <div className="pb-4">
                        <p className="text-sm font-medium text-white">Invoice Sent</p>
                        <p className="text-xs text-neutral-500">Email sent to {customer?.email || 'customer'}</p>
                     </div>
                  </div>
               )}

               {['Viewed', 'Partially Paid', 'Paid'].includes(invoice.status) && (
                  <div className="flex gap-4">
                     <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
                        <div className="w-px h-full bg-neutral-800 my-1"></div>
                     </div>
                     <div className="pb-4">
                        <p className="text-sm font-medium text-white">Invoice Viewed</p>
                        <p className="text-xs text-neutral-500">Customer opened portal link</p>
                     </div>
                  </div>
               )}

               {invoice.status === 'Paid' && (
                  <div className="flex gap-4">
                     <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                     </div>
                     <div>
                        <p className="text-sm font-medium text-white">Invoice Paid</p>
                        <p className="text-xs text-neutral-500">{format(parseISO(invoice.updatedAt), 'MMM d, yyyy h:mm a')} • {invoice.paymentMethod || 'Manual'}</p>
                     </div>
                  </div>
               )}
            </div>
         </div>
       </div>
      )}

      {/* Invoice Documents */}
      {!isDeleteOpen && !isSendOpen && (
        <div className="mt-8 dont-print">
          <h3 className="text-xl font-bold text-white mb-4">Invoice Documents</h3>
          <DocumentLibrary invoiceId={invoice.id} customerId={invoice.customerId} hideFilters />
        </div>
      )}
    </div>
  );
}
