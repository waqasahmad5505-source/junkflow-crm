import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../../store/DataContext';
import { Card, CardContent, Button, Input, Badge, Label, Textarea } from '../../components/ui';
import { format, parseISO } from 'date-fns';
import { Search, Plus, Calendar, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { JobStatus } from '../../types';

export default function Jobs() {
  const { data, addRecord } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isCreating, setIsCreating] = useState(false);
  const [leadId, setLeadId] = useState<string | undefined>(undefined);
  const [estimateId, setEstimateId] = useState<string | undefined>(undefined);
  
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  
  const [services, setServices] = useState<string[]>([]);
  const [estimateNumber, setEstimateNumber] = useState('');
  const [estimateTotal, setEstimateTotal] = useState(0);
  const [customerNotes, setCustomerNotes] = useState('');
  
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [time, setTime] = useState('09:00');
  const [internalNotes, setInternalNotes] = useState('');
  const [status, setStatus] = useState<JobStatus>('Scheduled');

  const [isEditingCustomer, setIsEditingCustomer] = useState(false);

  useEffect(() => {
    if (location.state?.creatingFromEstimate && location.state?.estimate) {
      const estimate = location.state.estimate;
      setIsCreating(true);
      setEstimateId(estimate.id);
      setLeadId(estimate.leadId);
      
      setCustomerName(estimate.customerName || '');
      setCustomerPhone(estimate.customerPhone || '');
      setCustomerEmail(estimate.customerEmail || '');
      setAddress(estimate.customerAddress || '');
      setCity(estimate.customerCity || '');
      setState(estimate.customerState || '');
      setZipCode(estimate.customerZip || '');
      
      setServices(estimate.services || []);
      setEstimateNumber(estimate.estimateNumber || '');
      setEstimateTotal(estimate.price || 0);
      setCustomerNotes(estimate.notes || '');
      
      setIsEditingCustomer(false);
      window.history.replaceState({}, document.title);
    } else if (isCreating && !estimateId) {
      setIsEditingCustomer(true);
    }
  }, [location.state, isCreating, estimateId]);

  const filteredJobs = data.jobs.filter(job => 
    (job.jobNumber && job.jobNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (job.address && job.address.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (job.customerName && job.customerName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Scheduled': return 'warning';
      case 'Dispatched': return 'warning';
      case 'On Route': return 'warning';
      case 'In Progress': return 'info';
      case 'Completed': return 'success';
      case 'Cancelled': return 'danger';
      default: return 'default';
    }
  };

  const handleSave = async () => {
    if (!address || !date || !time) {
      alert("Address, Date, and Time are required.");
      return;
    }
    
    const newId = `J${Date.now()}`;
    const nextNum = Math.max(2001, data.jobs.length ? parseInt(data.jobs[0].jobNumber.replace(data.settings.jobPrefix, '')) + 1 : 2001) || 2001;
    
    let customerId = undefined;
    if (estimateId) {
      const estimate = data.estimates.find(e => e.id === estimateId);
      console.log("Estimate", estimate);
      if (estimate) {
        customerId = estimate.customerId;
        console.log("Customer ID", customerId);
      }
    }
    if (!customerId && leadId) {
      const lead = data.leads.find(l => l.id === leadId);
      if (lead) {
        customerId = lead.customerId;
      }
    }

    if (!customerId) {
        alert("A valid customer ID is required. Please ensure the estimate or lead is associated with a customer.");
        return;
    }

const payload = {
  id: newId,
  jobNumber: `${data.settings.jobPrefix}${nextNum}`,
  customerId,
  estimateId,
  address,
  city,
  state,
  zipCode,
  scheduledDate: date,
  arrivalTime: time,
  serviceName: services.join(', '),
  notes: customerNotes,
  internalNotes,
  status,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};
    console.log("FINAL JOB PAYLOAD", payload);

    const insertedRecord = await addRecord('jobs', payload);
    
    // Reset state
    setCustomerName(''); setCustomerPhone(''); setCustomerEmail(''); setAddress(''); setCity(''); setState(''); setZipCode('');
    setLeadId(undefined); setEstimateId(undefined); setServices([]); setEstimateNumber(''); setEstimateTotal(0); setCustomerNotes('');
    setInternalNotes(''); setStatus('Scheduled');
    
    setIsCreating(false);
    const navId = insertedRecord?.id || newId;
    navigate(`/admin/jobs/${navId}`);
  };

  if (isCreating) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" onClick={() => {
            if (estimateId || leadId) {
              navigate(-1);
            } else {
              setIsCreating(false);
            }
          }}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-2xl font-bold ml-2">Schedule Job</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
               <CardContent className="p-6 space-y-4">
                  <div className="flex justify-between items-center border-b border-neutral-800 pb-2">
                    <h3 className="text-lg font-semibold">Customer & Service Location</h3>
                    {!isEditingCustomer && (
                      <Button variant="ghost" size="sm" onClick={() => setIsEditingCustomer(true)}>
                        Edit Details
                      </Button>
                    )}
                  </div>
                  <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${!isEditingCustomer ? 'opacity-70' : ''}`}>
                    <div>
                      <Label>Customer Name</Label>
                      <Input value={customerName} onChange={e => setCustomerName(e.target.value)} disabled={!isEditingCustomer} />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} disabled={!isEditingCustomer} />
                    </div>
                    <div>
                      <Label>Email</Label>
                      <Input value={customerEmail} onChange={e => setCustomerEmail(e.target.value)} disabled={!isEditingCustomer} />
                    </div>
                    <div>
                      <Label>Address</Label>
                      <Input value={address} onChange={e => setAddress(e.target.value)} disabled={!isEditingCustomer} />
                    </div>
                    <div>
                      <Label>City</Label>
                      <Input value={city} onChange={e => setCity(e.target.value)} disabled={!isEditingCustomer} />
                    </div>
                    <div>
                      <Label>State</Label>
                      <Input value={state} onChange={e => setState(e.target.value)} disabled={!isEditingCustomer} />
                    </div>
                    <div>
                      <Label>ZIP Code</Label>
                      <Input value={zipCode} onChange={e => setZipCode(e.target.value)} disabled={!isEditingCustomer} />
                    </div>
                  </div>
               </CardContent>
            </Card>

            <Card>
               <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-semibold border-b border-neutral-800 pb-2">Job Schedule & Assigment</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label>Job Date</Label>
                      <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
                    </div>
                    <div>
                      <Label>Arrival Time</Label>
                      <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
                    </div>
                    <div>
                      <Label>Job Status</Label>
                      <select 
                        className="flex h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 mt-1"
                        value={status}
                        onChange={e => setStatus(e.target.value as JobStatus)}
                      >
                         <option value="Scheduled">Scheduled</option>
                         <option value="In Progress">In Progress</option>
                         <option value="Completed">Completed</option>
                         <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
               </CardContent>
            </Card>

            <Card>
               <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-semibold border-b border-neutral-800 pb-2">Internal Notes (Not shown to customer)</h3>
                  <Textarea placeholder="Add instructions, parking info, etc..." className="h-32" value={internalNotes} onChange={e => setInternalNotes(e.target.value)} />
               </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6 space-y-4 opacity-80">
                <h3 className="text-lg font-semibold border-b border-neutral-800 pb-2">Estimate Details</h3>
                {estimateNumber && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-neutral-500">Estimate</span>
                    <span className="font-medium text-white">{estimateNumber}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-neutral-500">Services</span>
                  <span className="font-medium text-white text-right max-w-[60%]">{services?.join(', ') || 'General Service'}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-semibold border-t border-neutral-800 pt-2 mt-2">
                  <span className="text-neutral-500">Total Value</span>
                  <span className="text-green-500">{formatCurrency(estimateTotal)}</span>
                </div>
              </CardContent>
            </Card>

            {customerNotes && (
              <Card>
                <CardContent className="p-6 space-y-2 opacity-80">
                  <h3 className="text-sm font-semibold border-b border-neutral-800 pb-2">Customer Notes</h3>
                  <p className="text-sm text-neutral-300 bg-neutral-900 p-3 rounded-lg border border-neutral-800 whitespace-pre-wrap">{customerNotes}</p>
                </CardContent>
              </Card>
            )}

            <div className="flex justify-end gap-4 pt-4">
               <Button variant="outline" className="w-full" onClick={() => {
                 if (estimateId || leadId) {
                   navigate(-1);
                 } else {
                   setIsCreating(false);
                 }
               }}>Cancel</Button>
               <Button variant="primary" className="w-full" onClick={handleSave}>
                 <CheckCircle2 className="w-4 h-4 mr-2" /> Save Job
               </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <Input 
            className="pl-9" 
            placeholder="Search jobs by number or customer..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button onClick={() => setIsCreating(true)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Create Job
        </Button>
      </div>


      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-neutral-900/50 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Job #</th>
                  <th className="px-6 py-4 font-medium">Customer</th>
                  <th className="px-6 py-4 font-medium">Date & Time</th>
                  <th className="px-6 py-4 font-medium">Services</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {filteredJobs.map(job => {
                  const customer = data.customers.find(c => c.id === job.customerId);
                  return (
                    <tr key={job.id} onClick={() => navigate(`/admin/jobs/${job.id}`)} className="hover:bg-neutral-900/50 transition-colors cursor-pointer">
                      <td className="px-6 py-4 font-medium text-white">{job.jobNumber}</td>
                      <td className="px-6 py-4 text-neutral-300">
                        {customer?.name || 'Unknown'}
                        <div className="text-xs text-neutral-500">{job.address}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-neutral-300">{job.date ? format(parseISO(job.date), 'MMM d, yyyy') : 'No Date'}</div>
                        <div className="text-neutral-500 text-xs">{job.time}</div>
                      </td>
                      <td className="px-6 py-4 text-neutral-400">
                        {job.services?.join(', ')}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusColor(job.status) as any}>{job.status}</Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/admin/jobs/${job.id}`); }}>Manage</Button>
                      </td>
                    </tr>
                  )
                })}
                {filteredJobs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-neutral-500">
                      No jobs found.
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
