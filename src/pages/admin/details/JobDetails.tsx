import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../../store/DataContext';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Dialog, Label, Input, Textarea } from '../../../components/ui';
import { ArrowLeft, CheckCircle2, Clock, MapPin, Truck, Trash, Edit, Users, FileText } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { InvoiceBuilder } from '../../../components/InvoiceBuilder';
import { DocumentLibrary } from '../../../components/documents/DocumentLibrary';
import toast from 'react-hot-toast';

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateRecord, deleteRecord } = useAppStore();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isInvoiceBuilderOpen, setIsInvoiceBuilderOpen] = useState(false);
  
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [completionNotes, setCompletionNotes] = useState('');
  const [paymentCollected, setPaymentCollected] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [progressNoteText, setProgressNoteText] = useState('');
  
  const job = data.jobs.find(j => j.id === id);

  const [elapsed, setElapsed] = useState('');
  
  React.useEffect(() => {
    if (job?.status === 'In Progress' && job?.startedAt) {
       const updateElapsed = () => {
          const diffMs = new Date().getTime() - new Date(job.startedAt!).getTime();
          const hrs = Math.floor(diffMs / (1000 * 60 * 60));
          const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
          setElapsed(`${hrs}h ${mins}m`);
       };
       updateElapsed();
       const interval = setInterval(updateElapsed, 60000);
       return () => clearInterval(interval);
    }
  }, [job?.status, job?.startedAt]);

  const [editFormData, setEditFormData] = useState({
    date: job?.date ? job.date.split('T')[0] : '',
    time: job?.time || '',
    estimatedDuration: (job as any)?.estimatedDuration || '',
    address: job?.address || '',
    internalNotes: job?.internalNotes || '',
    notes: job?.notes || ''
  });

  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    if (!job) {
      const timer = setTimeout(() => setNotFound(true), 2000);
      return () => clearTimeout(timer);
    } else {
      setNotFound(false);
    }
  }, [job]);

  if (!job) {
    if (notFound) {
      return <div className="text-white p-6">Job not found</div>;
    }
    return (
      <div className="flex flex-col items-center justify-center p-12 text-neutral-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
        <p>Loading job details...</p>
      </div>
    );
  }
  const customer = data.customers.find(c => c.id === job.customerId);

  const handleStartJob = () => {
    const updatedActivities = [...(job.activities || [])];
    updatedActivities.push({id: Date.now().toString()+Math.random(), date: new Date().toISOString(), description: `Job Started`, type: 'system'});
    
    updateRecord('jobs', job.id, { 
        status: 'In Progress', 
        startedAt: new Date().toISOString(),
        activities: updatedActivities 
    });
  };

  const handleFinalComplete = () => {
    const updatedActivities = [...(job.activities || [])];
    const now = new Date().toISOString();
    updatedActivities.push({id: Date.now().toString()+Math.random(), date: now, description: `Customer Signed`, type: 'system'});
    updatedActivities.push({id: Date.now().toString()+Math.random(), date: now, description: `Before Photos Uploaded`, type: 'system'});
    updatedActivities.push({id: Date.now().toString()+Math.random(), date: now, description: `After Photos Uploaded`, type: 'system'});
    if (paymentCollected) updatedActivities.push({id: Date.now().toString()+Math.random(), date: now, description: `Payment Collected (${paymentMethod})`, type: 'system'});
    updatedActivities.push({id: Date.now().toString()+Math.random(), date: now, description: `Job Completed`, type: 'system'});
    updatedActivities.push({id: Date.now().toString()+Math.random(), date: now, description: `Ready for Invoicing`, type: 'system'});

    updateRecord('jobs', job.id, {
        status: 'Completed',
        completedAt: now,
        completionDetails: {
           notes: completionNotes,
           paymentCollected,
           paymentMethod
        },
        activities: updatedActivities
    });

    setCompleteModalOpen(false);
    toast.success('Job completed successfully!');
  };

  const handleAddProgressNote = () => {
    if (!progressNoteText.trim()) return;
    const newNote = { id: Date.now().toString(), date: new Date().toISOString(), text: progressNoteText, author: 'Admin' };
    const updatedNotes = [...(job.progressNotes || []), newNote];
    const updatedActivities = [...(job.activities || [])];
    updatedActivities.push({id: Date.now().toString()+Math.random(), date: new Date().toISOString(), description: `Progress Note Added`, type: 'system'});
    updateRecord('jobs', job.id, {
       progressNotes: updatedNotes,
       activities: updatedActivities
    });
    setProgressNoteText('');
  };

  const handleDelete = () => {
    deleteRecord('jobs', job.id);
    navigate('/admin/jobs', { replace: true });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateRecord('jobs', job.id, {
        date: editFormData.date,
        time: editFormData.time,
        address: editFormData.address,
        internalNotes: editFormData.internalNotes,
        notes: editFormData.notes
    });
    setIsEditOpen(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 sm:space-x-4 mb-4">
        <div className="flex items-center w-full sm:w-auto">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/jobs')}>
            <ArrowLeft className="h-5 w-5" />
            </Button>
            <h2 className="text-2xl font-bold ml-2">Job {job.jobNumber}</h2>
        </div>
        
        <div className="flex space-x-2 w-full sm:w-auto justify-end">
            <Button variant="secondary" size="icon" onClick={() => setIsEditOpen(true)}>
                <Edit className="h-4 w-4" />
            </Button>
            <Button variant="danger" size="icon" onClick={handleDelete}>
                <Trash className="h-4 w-4" />
            </Button>
            {job.status === 'Completed' && (
              <Button onClick={() => setIsInvoiceBuilderOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white ml-2">
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Invoice
              </Button>
            )}
            {job.status !== 'In Progress' && job.status !== 'Completed' && (
              <Button onClick={handleStartJob} className="bg-blue-600 hover:bg-blue-700 text-white ml-2">
                  Start Job
              </Button>
            )}
            {job.status === 'In Progress' && (
              <Button onClick={() => setCompleteModalOpen(true)} className="bg-green-600 hover:bg-green-700 text-white ml-2">
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Complete Job
              </Button>
            )}
        </div>
      </div>

      <Dialog isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Job">
        <form onSubmit={handleEditSubmit} className="space-y-4">
           <div>
             <Label>Date</Label>
             <Input type="date" required value={editFormData.date} onChange={e=>setEditFormData({...editFormData, date: e.target.value})} />
           </div>
           <div className="grid grid-cols-2 gap-4">
               <div>
                 <Label>Time</Label>
                 <Input type="time" required value={editFormData.time} onChange={e=>setEditFormData({...editFormData, time: e.target.value})} />
               </div>
               <div>
                 <Label>Est. Duration</Label>
                 <Input value={editFormData.estimatedDuration} placeholder="e.g. 2 hours" onChange={e=>setEditFormData({...editFormData, estimatedDuration: e.target.value})} />
               </div>
           </div>
           <div>
             <Label>Address</Label>
             <Input required value={editFormData.address} onChange={e=>setEditFormData({...editFormData, address: e.target.value})} />
           </div>
           <div>
             <Label>Internal Notes</Label>
             <Textarea value={editFormData.internalNotes} onChange={e=>setEditFormData({...editFormData, internalNotes: e.target.value})} />
           </div>
           <div>
             <Label>Customer Notes</Label>
             <Textarea value={editFormData.notes} onChange={e=>setEditFormData({...editFormData, notes: e.target.value})} />
           </div>
           <Button type="submit" className="w-full mt-4">Save Changes</Button>
        </form>
      </Dialog>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-8 space-y-8">
            <div className="flex flex-wrap gap-y-4 justify-between items-start">
              <div className="min-w-[150px]">
                <p className="text-neutral-500 text-sm mb-1 font-semibold uppercase tracking-wider">Status</p>
                <select 
                  className="w-full bg-neutral-900 border border-neutral-700 text-white rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                  value={job.status}
                  onChange={(e) => updateRecord('jobs', job.id, { status: e.target.value as any })}
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="On Route">On Route</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              
              <div>
                <p className="text-neutral-500 text-sm mb-1 font-semibold uppercase tracking-wider">Appointment</p>
                <div className="flex items-center text-white font-medium bg-neutral-900/50 border border-transparent px-2 py-1.5 rounded text-sm">
                  <Clock className="w-4 h-4 mr-2 text-neutral-400" />
                  {job.date ? format(parseISO(job.date), 'MMMM d, yyyy') : 'No Date'} at {job.time || 'No Time'}
                </div>
              </div>
            </div>

            <div className="border-t border-neutral-800 pt-6">
              <h4 className="font-medium text-white mb-4">Location</h4>
              <div className="flex items-start text-neutral-300 bg-neutral-900/50 p-4 rounded-lg">
                <MapPin className="w-5 h-5 mr-3 text-red-500 shrink-0 mt-0.5" />
                <p>{job.address}</p>
              </div>
            </div>

            <div className="border-t border-neutral-800 pt-6">
              <h4 className="font-medium text-white mb-4">Required Services</h4>
              <ul className="space-y-2">
                {job.services.map((s,i) => (
                  <li key={i} className="flex items-center justify-between py-2 border-b border-neutral-900 border-dashed text-neutral-300">
                    <span>{s}</span>
                    <CheckCircle2 className="w-4 h-4 text-neutral-600" />
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
              <CardTitle>Job Checklist</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {['Confirm arrival window with customer', 'Review special instructions', 'Secure items properly', 'Verify payment method before departure'].map((item, index) => (
                  <label key={index} className="flex items-center space-x-3 p-3 bg-neutral-900/50 rounded-lg border border-neutral-800 cursor-pointer hover:bg-neutral-900">
                    <input type="checkbox" className="h-5 w-5 rounded border-neutral-700 bg-neutral-950 text-red-600 focus:ring-red-600 focus:ring-offset-neutral-900" />
                    <span className="text-neutral-300">{item}</span>
                  </label>
                ))}
              </div>
            </CardContent>
        </Card>

        <div className="mt-8">
            <h3 className="text-xl font-bold text-white mb-4">Job Documents</h3>
            <DocumentLibrary jobId={job.id} customerId={job.customerId} hideFilters />
        </div>
        </div>

        <div className="space-y-6">
        {job.status === 'In Progress' && (
           <Card className="border-blue-600/50">
              <CardHeader className="bg-blue-600/10 border-b border-blue-600/20 pb-4">
                 <CardTitle className="text-blue-400">Live Job Progress</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                 <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                       <p className="text-neutral-500 mb-1">Started At</p>
                       <p className="text-white font-medium">{job.startedAt ? format(parseISO(job.startedAt), 'h:mm a') : '--'}</p>
                    </div>
                    <div>
                       <p className="text-neutral-500 mb-1">Elapsed Time</p>
                       <p className="text-white font-medium">{elapsed || '0h 0m'}</p>
                    </div>
                 </div>
                 
                 <div className="space-y-3">
                    <p className="text-sm font-medium text-neutral-300">Progress Notes</p>
                    <div className="space-y-3">
                       {job.progressNotes?.map(note => (
                          <div key={note.id} className="bg-neutral-900/50 p-3 rounded-lg border border-neutral-800">
                             <p className="text-sm text-neutral-300">{note.text}</p>
                             <p className="text-xs text-neutral-500 mt-2 text-right">{format(parseISO(note.date), 'h:mm a')}</p>
                          </div>
                       ))}
                       {(!job.progressNotes || job.progressNotes.length === 0) && (
                          <p className="text-sm text-neutral-600 italic">No notes added yet.</p>
                       )}
                    </div>
                 </div>

                 <div className="flex gap-2">
                    <Textarea 
                       placeholder="Add a progress note..." 
                       value={progressNoteText} 
                       onChange={e => setProgressNoteText(e.target.value)} 
                       className="min-h-[40px] text-sm"
                    />
                    <Button onClick={handleAddProgressNote} disabled={!progressNoteText.trim()} className="bg-blue-600 hover:bg-blue-700 text-white shrink-0 mt-1">Add</Button>
                 </div>
              </CardContent>
           </Card>
        )}
        {job.activities && job.activities.length > 0 && (
           <Card>
              <CardHeader>
                 <CardTitle>Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                 <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-neutral-800 before:to-transparent">
                    {job.activities.slice().reverse().map((act) => (
                       <div key={act.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                          <div className="flex items-center justify-center w-5 h-5 rounded-full border border-neutral-800 bg-neutral-950 text-neutral-400 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                             <div className="w-1.5 h-1.5 bg-neutral-400 rounded-full"></div>
                          </div>
                          <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.25rem)] p-3 rounded bg-neutral-900/50 border border-neutral-800 shadow">
                             <div className="flex items-center justify-between space-x-2 mb-1">
                                <span className="font-medium text-white text-sm">{act.description}</span>
                                <time className="text-xs font-medium text-neutral-500">{new Date(act.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</time>
                             </div>
                             <div className="text-xs text-neutral-400 mb-0.5">{new Date(act.date).toLocaleDateString()}</div>
                          </div>
                       </div>
                    ))}
                 </div>
              </CardContent>
           </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="p-4 bg-neutral-900 rounded-lg">
                <p className="font-medium text-white">{job.customerName || customer?.name}</p>
                <p className="text-sm text-neutral-400 mt-1">{job.customerPhone || customer?.phone}</p>
                <p className="text-sm text-neutral-400">{job.customerEmail || customer?.email}</p>
                {customer && <Button variant="outline" size="sm" className="w-full mt-4" onClick={() => navigate(`/admin/customers/${customer.id}`)}>View Profile</Button>}
             </div>
             <div>
                <p className="text-sm font-medium text-neutral-300 mb-2">Customer Notes</p>
                <div className="text-sm text-neutral-500 p-3 bg-neutral-900/50 rounded-lg whitespace-pre-wrap">
                  {job.customerNotes || job.notes || 'No customer notes.'}
                </div>
             </div>
             <div>
                <p className="text-sm font-medium text-neutral-300 mb-2">Internal Notes</p>
                <div className="text-sm text-neutral-500 p-3 bg-neutral-900/50 rounded-lg whitespace-pre-wrap">
                  {job.internalNotes || 'No internal notes.'}
                </div>
             </div>
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
               <CardTitle>Job Timeline</CardTitle>
            </CardHeader>
            <CardContent>
               <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-neutral-800 before:to-transparent">
                  <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                     <div className="flex items-center justify-center w-4 h-4 rounded-full border border-neutral-500 bg-neutral-900 text-neutral-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 ml-[1px]"></div>
                     <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] ml-4">
                        <div className="flex flex-col">
                           <span className="font-medium text-sm text-white">Job Created</span>
                           <span className="text-xs text-neutral-500">{format(parseISO(job.createdAt), 'MMM d, yyyy h:mm a')}</span>
                        </div>
                     </div>
                  </div>
                  {job.status === 'Completed' && (
                     <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-4 h-4 rounded-full border border-green-500 bg-neutral-900 text-neutral-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 ml-[1px]"></div>
                        <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] ml-4">
                           <div className="flex flex-col">
                              <span className="font-medium text-sm text-white">Job Completed</span>
                           </div>
                        </div>
                     </div>
                  )}
               </div>
            </CardContent>
         </Card>
      </div>
      </div>

      <Dialog isOpen={completeModalOpen} onClose={() => setCompleteModalOpen(false)} title="Complete Job">
         <div className="space-y-6 pt-2">
             <div>
                <Label>Completion Notes</Label>
                <Textarea className="w-full mt-1" value={completionNotes} onChange={e => setCompletionNotes(e.target.value)} placeholder="Enter details about how the job went..." />
             </div>
             
             <div className="grid grid-cols-2 gap-4">
                <div>
                   <Label>Before Photos</Label>
                   <div className="border-2 border-dashed border-neutral-700 rounded-lg p-6 text-center cursor-pointer hover:bg-neutral-900 bg-neutral-900/50 mt-1">
                      <span className="text-sm text-neutral-400">Click to upload</span>
                   </div>
                </div>
                <div>
                   <Label>After Photos</Label>
                   <div className="border-2 border-dashed border-neutral-700 rounded-lg p-6 text-center cursor-pointer hover:bg-neutral-900 bg-neutral-900/50 mt-1">
                      <span className="text-sm text-neutral-400">Click to upload</span>
                   </div>
                </div>
             </div>

             <div>
                <Label>Customer Signature</Label>
                <div className="border border-neutral-700 bg-neutral-900/50 rounded-lg h-24 flex items-center justify-center mt-1">
                   <span className="text-sm text-neutral-500">Signature pad placeholder</span>
                </div>
             </div>

             <div>
                <Label>Payment Collected?</Label>
                <div className="flex gap-4 mt-2">
                   <label className="flex items-center space-x-2 cursor-pointer">
                      <input type="radio" className="focus:ring-indigo-500 text-indigo-600 bg-neutral-900 border-neutral-700" checked={paymentCollected} onChange={() => setPaymentCollected(true)} />
                      <span className="text-white text-sm">Yes</span>
                   </label>
                   <label className="flex items-center space-x-2 cursor-pointer">
                      <input type="radio" className="focus:ring-indigo-500 text-indigo-600 bg-neutral-900 border-neutral-700" checked={!paymentCollected} onChange={() => setPaymentCollected(false)} />
                      <span className="text-white text-sm">No</span>
                   </label>
                </div>
             </div>

             {paymentCollected && (
                <div>
                   <Label>Payment Method</Label>
                   <select 
                      className="w-full bg-neutral-900 border border-neutral-700 text-white rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 mt-1"
                      value={paymentMethod}
                      onChange={e => setPaymentMethod(e.target.value)}
                   >
                      <option value="">Select Method</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Check">Check</option>
                      <option value="Other">Other</option>
                   </select>
                </div>
             )}

             <div className="flex justify-end gap-3 pt-4 border-t border-neutral-800">
                <Button variant="outline" onClick={() => setCompleteModalOpen(false)}>Cancel</Button>
                <Button variant="primary" className="bg-green-600 hover:bg-green-700 text-white border-green-600" onClick={handleFinalComplete}><CheckCircle2 className="w-4 h-4 mr-2"/> Complete Job</Button>
             </div>
         </div>
      </Dialog>
      <InvoiceBuilder 
         jobId={job.id} 
         isOpen={isInvoiceBuilderOpen} 
         onClose={() => {
            setIsInvoiceBuilderOpen(false);
         }} 
      />
    </div>
  );
}
