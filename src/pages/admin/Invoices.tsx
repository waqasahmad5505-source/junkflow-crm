import React, { useState } from 'react';
import { useAppStore } from '../../store/DataContext';
import { Card, CardContent, Button, Input, Badge, Dialog } from '../../components/ui';
import { format, parseISO, isAfter, isBefore, startOfMonth } from 'date-fns';
import { Search, Eye, Download, Send, Copy, Trash, FileText, CheckCircle2, AlertCircle, DollarSign, ArrowRight, Plus } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { InvoiceBuilder } from '../../components/InvoiceBuilder';

export default function Invoices() {
  const { data, updateRecord, deleteRecord, addRecord } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deleteModal, setDeleteModal] = useState<string | null>(null);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const navigate = useNavigate();

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Draft': return 'default';
      case 'Sent': return 'info';
      case 'Viewed': return 'warning';
      case 'Partially Paid': return 'warning';
      case 'Paid': return 'success';
      case 'Overdue': return 'danger';
      case 'Cancelled': return 'danger';
      default: return 'default';
    }
  };

  const filteredInvoices = data.invoices.filter(inv => {
    const customer = data.customers.find(c => c.id === inv.customerId);
    const job = data.jobs.find(j => j.id === inv.jobId);
    
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
       (inv.invoiceNumber && inv.invoiceNumber.toLowerCase().includes(searchLower)) ||
       (customer?.name || '').toLowerCase().includes(searchLower) ||
       (job?.jobNumber || '').toLowerCase().includes(searchLower);

    const isInvOverdue = isBefore(parseISO(inv.dueDate), new Date()) && !['Paid', 'Cancelled'].includes(inv.status);
    const displayStatus = isInvOverdue ? 'Overdue' : inv.status;
    
    const matchesStatus = statusFilter === 'All' || displayStatus === statusFilter;
    
    return matchesSearch && matchesStatus;
  }).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Dashboard Stats
  const totalRevenue = data.invoices.filter(i => i.status === 'Paid').reduce((sum, i) => sum + (i.total || i.amount || 0), 0);
  const paidCount = data.invoices.filter(i => i.status === 'Paid').length;
  const pendingPayments = data.invoices.filter(i => ['Draft', 'Sent', 'Viewed', 'Partially Paid'].includes(i.status)).reduce((sum, i) => sum + (i.total || i.amount || 0), 0);
  const overdueAmount = data.invoices.filter(i => i.status === 'Overdue' || (isBefore(parseISO(i.dueDate), new Date()) && !['Paid', 'Cancelled'].includes(i.status))).reduce((sum, i) => sum + (i.total || i.amount || 0), 0);
  
  const currentMonth = startOfMonth(new Date());
  const monthlyRevenue = data.invoices.filter(i => i.status === 'Paid' && isAfter(parseISO(i.createdAt), currentMonth)).reduce((sum, i) => sum + (i.total || i.amount || 0), 0);
  const averageInvoice = paidCount > 0 ? totalRevenue / paidCount : 0;

  const handleDeleteClick = (id: string) => {
      setDeleteModal(id);
  };

  const confirmDelete = () => {
      if(!deleteModal) return;
      deleteRecord('invoices', deleteModal);
      toast.success('Invoice Deleted');
      setDeleteModal(null);
  };

  const handleDuplicate = (id: string) => {
      const invToDuplicate = data.invoices.find(i => i.id === id);
      if(!invToDuplicate) return;
      const newInv = {
          ...invToDuplicate,
          id: `I${Date.now()}`,
          invoiceNumber: `INV-${Date.now().toString().slice(-4)}`,
          status: 'Draft' as const,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
      };
      addRecord('invoices', newInv);
      toast.success('Invoice Duplicated');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
         <h1 className="text-2xl font-bold text-white">Invoices</h1>
         <Button onClick={() => setIsBuilderOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white"><Plus className="w-4 h-4 mr-2" /> Create Invoice</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="bg-neutral-900 border-neutral-800">
             <CardContent className="p-4">
                <div className="flex items-center space-x-2 text-neutral-400 mb-2">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-xs uppercase font-semibold">Total Revenue</span>
                </div>
                <div className="text-xl font-bold text-white">{formatCurrency(totalRevenue)}</div>
             </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-800">
             <CardContent className="p-4">
                <div className="flex items-center space-x-2 text-green-400 mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-xs uppercase font-semibold">Paid Invoices</span>
                </div>
                <div className="text-xl font-bold text-white">{paidCount}</div>
             </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-800">
             <CardContent className="p-4">
                <div className="flex items-center space-x-2 text-blue-400 mb-2">
                    <FileText className="w-4 h-4" />
                    <span className="text-xs uppercase font-semibold">Pending</span>
                </div>
                <div className="text-xl font-bold text-white">{formatCurrency(pendingPayments)}</div>
             </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-800">
             <CardContent className="p-4">
                <div className="flex items-center space-x-2 text-red-400 mb-2">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-xs uppercase font-semibold">Overdue</span>
                </div>
                <div className="text-xl font-bold text-white">{formatCurrency(overdueAmount)}</div>
             </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-800">
             <CardContent className="p-4">
                <div className="flex items-center space-x-2 text-indigo-400 mb-2">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-xs uppercase font-semibold">Monthly Rev</span>
                </div>
                <div className="text-xl font-bold text-white">{formatCurrency(monthlyRevenue)}</div>
             </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-800">
             <CardContent className="p-4">
                <div className="flex items-center space-x-2 text-neutral-400 mb-2">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-xs uppercase font-semibold">Avg Invoice</span>
                </div>
                <div className="text-xl font-bold text-white">{formatCurrency(averageInvoice)}</div>
             </CardContent>
          </Card>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-neutral-900 p-4 rounded-xl border border-neutral-800">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <Input 
            className="pl-9 bg-neutral-950 border-neutral-700" 
            placeholder="Search by invoice, customer, or job..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex space-x-2 w-full sm:w-auto">
           <select 
              className="bg-neutral-950 border border-neutral-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-auto"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
           >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Viewed">Viewed</option>
              <option value="Paid">Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Overdue">Overdue</option>
              <option value="Cancelled">Cancelled</option>
           </select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Invoice #</th>
                  <th className="px-6 py-4 font-medium">Customer</th>
                  <th className="px-6 py-4 font-medium">Job</th>
                  <th className="px-6 py-4 font-medium">Issue Date</th>
                  <th className="px-6 py-4 font-medium">Due Date</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Amount</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {filteredInvoices.map(inv => {
                  const customer = data.customers.find(c => c.id === inv.customerId);
                  const job = data.jobs.find(j => j.id === inv.jobId);
                  const isInvOverdue = isBefore(parseISO(inv.dueDate), new Date()) && !['Paid', 'Cancelled'].includes(inv.status);
                  const displayStatus = isInvOverdue ? 'Overdue' : inv.status;

                  return (
                    <tr key={inv.id} className="hover:bg-neutral-900/50 transition-colors group">
                      <td className="px-6 py-4 font-medium text-white">{inv.invoiceNumber}</td>
                      <td className="px-6 py-4 text-neutral-300">
                        {customer?.name || 'Unknown User'}
                      </td>
                      <td className="px-6 py-4 text-neutral-400">
                        {job?.jobNumber || '-'}
                      </td>
                      <td className="px-6 py-4 text-neutral-400">
                        {format(parseISO(inv.date || inv.issueDate || inv.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="px-6 py-4 text-neutral-400">
                        {format(parseISO(inv.dueDate), 'MMM d, yyyy')}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusColor(displayStatus) as any}>{displayStatus}</Badge>
                      </td>
                      <td className="px-6 py-4 font-medium text-white">
                        {formatCurrency(inv.total || inv.amount || 0)}
                      </td>
                       <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                           <Button variant="ghost" size="icon" onClick={() => navigate(`/admin/invoices/${inv.id}`)} title="View Detail"><Eye className="w-4 h-4 text-neutral-400 hover:text-white" /></Button>
                           <Button variant="ghost" size="icon" onClick={() => handleDuplicate(inv.id)} title="Duplicate"><Copy className="w-4 h-4 text-yellow-400 hover:text-yellow-300" /></Button>
                           <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(inv.id)} title="Delete"><Trash className="w-4 h-4 text-red-500 hover:text-red-400" /></Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredInvoices.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-neutral-500">
                       <div className="flex flex-col items-center justify-center space-y-3">
                          <FileText className="w-12 h-12 text-neutral-700" />
                          <p>No invoices found matching your filters.</p>
                       </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog isOpen={deleteModal !== null} onClose={() => setDeleteModal(null)} title="Delete Invoice">
         <div className="space-y-4">
            <p className="text-neutral-300">Are you sure you want to delete this invoice? This action cannot be undone.</p>
            <div className="flex justify-end space-x-3 pt-4 border-t border-neutral-800">
               <Button variant="outline" onClick={() => setDeleteModal(null)}>Cancel</Button>
               <Button variant="danger" onClick={confirmDelete}>Delete Invoice</Button>
            </div>
         </div>
      </Dialog>
      <InvoiceBuilder isOpen={isBuilderOpen} onClose={() => setIsBuilderOpen(false)} />
    </div>
  );
}
