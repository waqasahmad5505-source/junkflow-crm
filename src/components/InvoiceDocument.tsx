import React from 'react';
import { Invoice } from '../types';
import { formatCurrency } from '../lib/utils';
import { format, parseISO } from 'date-fns';
import { Truck } from 'lucide-react';
import { useAppStore } from '../store/DataContext';

export function InvoiceDocument({ invoice, customer, job }: { invoice: Invoice, customer: any, job: any }) {
  const { data } = useAppStore();
  const settings = data.settings;

  if (!invoice) return null;

  return (
    <div className="bg-white text-neutral-900 p-8 max-w-4xl mx-auto rounded-lg shadow-sm" id="invoice-printable-area" style={{ minHeight: '1056px' }}>
       {/* PDF / Professional Invoice Layout */}
       
       <div className="flex justify-between items-start border-b border-neutral-200 pb-8 mb-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              {settings.companyLogo ? (
                  <img src={settings.companyLogo} alt="Logo" className="h-10 object-contain" />
              ) : (
                  <div className="bg-blue-600 p-2 rounded-lg" style={{ backgroundColor: settings.primaryColor }}>
                     <Truck className="h-6 w-6 text-white" />
                  </div>
              )}
              <span className="text-xl font-bold uppercase tracking-wider text-neutral-900">{settings.companyName}</span>
            </div>
            <p className="text-sm text-neutral-500 font-medium">{settings.streetAddress || '123 Clean Street'}</p>
            <p className="text-sm text-neutral-500 font-medium">{settings.city || 'Los Angeles'}, {settings.state || 'CA'} {settings.zipCode || '90001'}</p>
            <p className="text-sm text-neutral-500 mt-2 font-medium">{settings.businessEmail || 'contact@example.com'}</p>
            <p className="text-sm text-neutral-500 font-medium">{settings.businessPhone || '(800) 555-JUNK'}</p>
            {settings.website && <p className="text-sm text-neutral-500 font-medium">{settings.website}</p>}
            {settings.taxId && <p className="text-sm text-neutral-500 font-medium mt-1">Tax ID: {settings.taxId}</p>}
          </div>
          <div className="text-right">
             <h1 className="text-4xl font-black text-neutral-200 uppercase mb-2">Invoice</h1>
             <p className="text-lg font-bold text-neutral-800">{invoice.invoiceNumber}</p>
             <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-4 text-sm">
                <span className="text-neutral-500 font-medium">Date:</span>
                <span className="font-semibold">{format(parseISO(invoice.date || invoice.createdAt), 'MMM d, yyyy')}</span>
                <span className="text-neutral-500 font-medium">Due Date:</span>
                <span className="font-semibold">{format(parseISO(invoice.dueDate), 'MMM d, yyyy')}</span>
                {job?.jobNumber && (
                   <>
                      <span className="text-neutral-500 font-medium mt-2">Job:</span>
                      <span className="font-semibold mt-2">{job.jobNumber}</span>
                   </>
                )}
             </div>
          </div>
       </div>

       <div className="flex justify-between items-start mb-10">
          <div>
             <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-2">Billed To</h3>
             <p className="text-lg font-bold text-neutral-800">{customer?.name || job?.customerName || 'Customer'}</p>
             <p className="text-neutral-600 font-medium">{customer?.address || job?.address}</p>
             <p className="text-neutral-600 font-medium">{customer?.phone || job?.customerPhone}</p>
             <p className="text-neutral-600 font-medium">{customer?.email || job?.customerEmail}</p>
          </div>
          {invoice.status === 'Paid' && (
             <div className="inline-block border-4 border-green-500 text-green-500 font-black text-3xl uppercase tracking-widest px-4 py-2 transform rotate-12 opacity-80">
                PAID
             </div>
          )}
          {invoice.status === 'Cancelled' && (
             <div className="inline-block border-4 border-red-500 text-red-500 font-black text-3xl uppercase tracking-widest px-4 py-2 transform -rotate-12 opacity-80">
                CANCELLED
             </div>
          )}
       </div>

       <div className="mb-10">
          <table className="w-full text-left">
             <thead>
                <tr className="border-b-2 border-neutral-800">
                   <th className="py-3 px-2 font-bold text-sm uppercase text-neutral-800 w-1/2">Description</th>
                   <th className="py-3 px-2 font-bold text-sm uppercase text-neutral-800 text-center">Qty</th>
                   <th className="py-3 px-2 font-bold text-sm uppercase text-neutral-800 text-right">Unit Price</th>
                   <th className="py-3 px-2 font-bold text-sm uppercase text-neutral-800 text-right">Amount</th>
                </tr>
             </thead>
             <tbody>
                {invoice.items?.map((item, idx) => (
                   <tr key={idx} className="border-b border-neutral-200">
                      <td className="py-4 px-2 font-medium text-neutral-800">{item.description}</td>
                      <td className="py-4 px-2 font-medium text-neutral-600 text-center">{item.quantity}</td>
                      <td className="py-4 px-2 font-medium text-neutral-600 text-right">{formatCurrency(item.unitPrice)}</td>
                      <td className="py-4 px-2 font-medium text-neutral-800 text-right">{formatCurrency(item.amount)}</td>
                   </tr>
                ))}
             </tbody>
          </table>
       </div>

       <div className="flex justify-end mb-10">
          <div className="w-64 space-y-3">
             <div className="flex justify-between text-neutral-600 font-medium">
                <span>Subtotal</span>
                <span>{formatCurrency(invoice.subtotal || invoice.total || invoice.amount || 0)}</span>
             </div>
             {(invoice.discount || 0) > 0 && (
                <div className="flex justify-between text-red-500 font-medium">
                   <span>Discount</span>
                   <span>-{formatCurrency(invoice.discount)}</span>
                </div>
             )}
             {(invoice.tax || 0) > 0 && (
                <div className="flex justify-between text-neutral-600 font-medium">
                   <span>{settings.taxName || 'Tax'}</span>
                   <span>{formatCurrency(invoice.tax)}</span>
                </div>
             )}
             <div className="flex justify-between text-xl font-bold text-neutral-900 border-t-2 border-neutral-800 pt-3">
                <span>Total</span>
                <span>{formatCurrency(invoice.total || invoice.amount || 0)}</span>
             </div>
             {invoice.status === 'Paid' && invoice.paymentMethod && (
                <div className="flex justify-between text-sm text-neutral-500 font-medium mt-2">
                   <span>Amount Paid</span>
                   <span>{formatCurrency(invoice.total || invoice.amount || 0)}</span>
                </div>
             )}
          </div>
       </div>

       {invoice.customerNotes && (
          <div className="mb-10">
             <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-2">Notes</h3>
             <p className="text-neutral-700 font-medium whitespace-pre-wrap">{invoice.customerNotes}</p>
          </div>
       )}

       {invoice.status !== 'Paid' && (
          <div className="bg-neutral-50 p-6 rounded-lg text-center">
             <h3 className="font-bold text-neutral-800 mb-2">Payment Instructions</h3>
             <p className="text-neutral-600 font-medium mb-4">Please make checks payable to {settings.companyName} or pay online via the customer portal.</p>
             <p className="text-sm text-neutral-500 font-medium">{settings.invoiceFooterText || 'Thank you for your business!'}</p>
          </div>
       )}
    </div>
  );
}
