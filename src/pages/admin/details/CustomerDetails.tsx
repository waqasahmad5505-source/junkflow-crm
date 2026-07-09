import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../../store/DataContext';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Dialog, Label, Input } from '../../../components/ui';
import { ArrowLeft, Trash, Phone, Mail, MapPin, Edit } from 'lucide-react';
import { formatCurrency } from '../../../lib/utils';
import { format, parseISO } from 'date-fns';
import { DocumentLibrary } from '../../../components/documents/DocumentLibrary';

export default function CustomerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateRecord, deleteRecord } = useAppStore();
  const [isEditOpen, setIsEditOpen] = useState(false);
  
  const customer = data.customers.find(c => c.id === id);

  const [editFormData, setEditFormData] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    email: customer?.email || '',
    address: customer?.address || '',
  });

  const [activeTab, setActiveTab] = useState<'overview' | 'documents'>('overview');

  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    if (!customer) {
      const timer = setTimeout(() => setNotFound(true), 2000);
      return () => clearTimeout(timer);
    } else {
      setNotFound(false);
    }
  }, [customer]);

  if (!customer) {
    if (notFound) {
      return <div className="text-white p-6">Customer not found</div>;
    }
    return (
      <div className="flex flex-col items-center justify-center p-12 text-neutral-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
        <p>Loading customer details...</p>
      </div>
    );
  }

  const getJobs = () => data.jobs.filter(j => j.customerId === id);
  const getInvoices = () => data.invoices.filter(i => i.customerId === id);

const lifetimeValue = getInvoices()
  .filter(i => i.status === 'Paid')
  .reduce((sum, i) => sum + (Number(i.total || i.amount) || 0), 0);

  const handleDelete = () => {
    deleteRecord('customers', customer.id);
    navigate('/admin/customers', { replace: true });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateRecord('customers', customer.id, editFormData);
    setIsEditOpen(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-4 mb-4">
        <div className="flex items-center w-full sm:w-auto">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/customers')}>
            <ArrowLeft className="h-5 w-5" />
            </Button>
            <h2 className="text-2xl font-bold ml-2">Customer Profile</h2>
        </div>
        <div className="flex-1"></div>
        <div className="flex space-x-2">
            <Button variant="secondary" size="icon" onClick={() => setIsEditOpen(true)}>
                <Edit className="h-4 w-4" />
            </Button>
            <Button variant="danger" size="icon" onClick={handleDelete}>
                <Trash className="h-4 w-4" />
            </Button>
        </div>
      </div>

      <Dialog isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Customer">
        <form onSubmit={handleEditSubmit} className="space-y-4">
           <div>
             <Label>Name</Label>
             <Input required value={editFormData.name} onChange={e=>setEditFormData({...editFormData, name: e.target.value})} />
           </div>
           <div>
             <Label>Phone</Label>
             <Input required value={editFormData.phone} onChange={e=>setEditFormData({...editFormData, phone: e.target.value})} />
           </div>
           <div>
             <Label>Email</Label>
             <Input type="email" value={editFormData.email} onChange={e=>setEditFormData({...editFormData, email: e.target.value})} />
           </div>
           <div>
             <Label>Address</Label>
             <Input required value={editFormData.address} onChange={e=>setEditFormData({...editFormData, address: e.target.value})} />
           </div>
           <Button type="submit" className="w-full mt-4">Save Changes</Button>
        </form>
      </Dialog>
      
      <div className="flex space-x-4 border-b border-neutral-800 mb-6">
          <button 
              className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'overview' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-neutral-400 hover:text-white'}`}
              onClick={() => setActiveTab('overview')}
          >
              Overview
          </button>
          <button 
              className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'documents' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-neutral-400 hover:text-white'}`}
              onClick={() => setActiveTab('documents')}
          >
              Documents
          </button>
      </div>

      {activeTab === 'overview' ? (
      <div className="grid md:grid-cols-3 gap-6">

        <Card className="md:col-span-1 border-neutral-800">
          <CardContent className="pt-6">
            <div className="h-20 w-20 bg-neutral-800 border border-neutral-700 rounded-full flex items-center justify-center text-2xl font-bold text-white mb-4 mx-auto">
              {customer.name?.split(' ').map((n: string) => n[0]).join('') || 'C'}
            </div>
            <h3 className="text-xl font-bold text-center mb-1">{customer.name}</h3>
            <p className="text-neutral-500 text-sm text-center mb-6">Customer since {format(parseISO(customer.createdAt), 'MMM yyyy')}</p>
            
            <div className="space-y-4 text-sm">
              <div className="flex items-center text-neutral-300">
                <Phone className="w-4 h-4 mr-3 text-neutral-500" />
                {customer.phone}
              </div>
              <div className="flex items-center text-neutral-300">
                <Mail className="w-4 h-4 mr-3 text-neutral-500" />
                {customer.email}
              </div>
              <div className="flex items-center text-neutral-300">
                <MapPin className="w-4 h-4 mr-3 text-neutral-500" />
                {customer.address}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-neutral-800 text-center">
              <p className="text-sm text-neutral-500 mb-1">Lifetime Value</p>
              <p className="text-3xl font-bold text-green-400">{formatCurrency(lifetimeValue)}</p>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b border-neutral-800">
              <CardTitle>Job History</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 p-0">
              {getJobs().length === 0 ? (
                <div className="p-6 text-center text-neutral-500">No jobs found for this customer.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-neutral-500 bg-neutral-900/50">
                      <tr>
                        <th className="px-6 py-3 font-medium whitespace-nowrap">Job #</th>
                        <th className="px-6 py-3 font-medium whitespace-nowrap">Date</th>
                        <th className="px-6 py-3 font-medium whitespace-nowrap">Services</th>
                        <th className="px-6 py-3 font-medium whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                      {getJobs().map(job => (
                        <tr key={job.id} className="hover:bg-neutral-900/50 cursor-pointer" onClick={() => navigate(`/admin/jobs/${job.id}`)}>
                          <td className="px-6 py-4 font-medium text-white whitespace-nowrap">{job.jobNumber}</td>
                          <td className="px-6 py-4 whitespace-nowrap">{job.date ? format(parseISO(job.date), 'MMM d, yyyy') : 'No Date'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">{job.services?.[0] || 'None'}</td>
                          <td className="px-6 py-4 whitespace-nowrap"><Badge>{job.status}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b border-neutral-800">
              <CardTitle>Invoices</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 p-0">
              {getInvoices().length === 0 ? (
                <div className="p-6 text-center text-neutral-500">No invoices.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-neutral-500 bg-neutral-900/50">
                      <tr>
                        <th className="px-6 py-3 font-medium whitespace-nowrap">Invoice #</th>
                        <th className="px-6 py-3 font-medium whitespace-nowrap">Amount</th>
                        <th className="px-6 py-3 font-medium whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                      {getInvoices().map(inv => (
                        <tr key={inv.id} className="hover:bg-neutral-900/50">
                          <td className="px-6 py-4 font-medium text-white whitespace-nowrap">{inv.invoiceNumber}</td>
                          <td className="px-6 py-4 font-medium whitespace-nowrap">{formatCurrency(inv.total || inv.amount || 0)}</td>
                          <td className="px-6 py-4 whitespace-nowrap"><Badge variant={inv.status === 'Paid' ? 'success' : 'warning'}>{inv.status}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      ) : (
         <DocumentLibrary customerId={customer.id} hideFilters />
      )}
    </div>
  );
}
