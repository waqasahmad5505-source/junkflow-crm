import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/DataContext';
import { Card, CardContent, Button, Input, Dialog, Label } from '../../components/ui';
import { format, parseISO } from 'date-fns';
import { Search, Plus } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

export default function Customers() {
  const { data, addRecord } = useAppStore();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCust, setNewCust] = useState({ name: '', phone: '', email: '', address: '' });

const filteredCustomers = data.customers.filter(customer => 
    (customer.name && customer.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (customer.phone && customer.phone.includes(searchTerm)) ||
    (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase()))
).map(customer => {
  const customerInvoices = data.invoices.filter(inv => inv.customerId === customer.id && inv.status === 'Paid');
  const totalRevenue = customerInvoices.reduce((sum, inv) => sum + (Number(inv.total || inv.amount) || 0), 0);
  return { ...customer, totalRevenue };
});

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const names = newCust.name.split(' ');
    const firstName = names[0];
    const lastName = names.slice(1).join(' ');

    addRecord('customers', {
      id: `C${Date.now()}`,
      firstName,
      lastName,
      name: newCust.name,
      phone: newCust.phone,
      email: newCust.email,
      address: newCust.address,
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <Input 
            className="pl-9" 
            placeholder="Search customers..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Add Customer
        </Button>
      </div>
      
      <Dialog isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add New Customer">
        <form onSubmit={handleAddSubmit} className="space-y-4">
           <div>
             <Label>Name</Label>
             <Input required value={newCust.name} onChange={e=>setNewCust({...newCust, name: e.target.value})} />
           </div>
           <div>
             <Label>Phone</Label>
             <Input required value={newCust.phone} onChange={e=>setNewCust({...newCust, phone: e.target.value})} />
           </div>
           <div>
             <Label>Email</Label>
             <Input required value={newCust.email} onChange={e=>setNewCust({...newCust, email: e.target.value})} />
           </div>
           <div>
             <Label>Address</Label>
             <Input required value={newCust.address} onChange={e=>setNewCust({...newCust, address: e.target.value})} />
           </div>
           <Button type="submit" className="w-full mt-4">Save Customer</Button>
        </form>
      </Dialog>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-neutral-900/50 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Customer Name</th>
                  <th className="px-6 py-4 font-medium">Contact Details</th>
                  <th className="px-6 py-4 font-medium">Address</th>
                  <th className="px-6 py-4 font-medium">Total Revenue</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {filteredCustomers.map(customer => (
                  <tr key={customer.id} onClick={() => navigate(`/admin/customers/${customer.id}`)} className="hover:bg-neutral-900/50 transition-colors cursor-pointer">
                    <td className="px-6 py-4 font-medium text-white">{customer.name}</td>
                    <td className="px-6 py-4">
                      <div className="text-neutral-300">{customer.phone}</div>
                      <div className="text-neutral-500 text-xs">{customer.email}</div>
                    </td>
                    <td className="px-6 py-4 text-neutral-400">{customer.address}</td>
                    <td className="px-6 py-4 font-medium text-green-400">
                      {formatCurrency(customer.totalRevenue)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/admin/customers/${customer.id}`); }}>View Profile</Button>
                    </td>
                  </tr>
                ))}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-neutral-500">
                      No customers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
