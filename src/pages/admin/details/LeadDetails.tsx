import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../../store/DataContext';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Dialog, Label, Input, Textarea } from '../../../components/ui';
import { ArrowLeft, Check, Trash, Edit, UploadCloud } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { formatCurrency } from '../../../lib/utils';

export default function LeadDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateRecord, deleteRecord, convertLeadToCustomer } = useAppStore();
  const [isEditOpen, setIsEditOpen] = useState(false);
  
  const lead = data.leads.find(l => l.id === id);

  const [editFormData, setEditFormData] = useState({
    name: lead?.name || '',
    phone: lead?.phone || '',
    email: lead?.email || '',
    address: lead?.address || '',
    city: lead?.city || '',
    zipCode: lead?.zipCode || '',
    serviceType: lead?.serviceType || 'Junk Removal',
    estimatedValue: lead?.estimatedValue || '1/2 Truck',
    priority: lead?.priority || 'Normal',
    leadSource: lead?.leadSource || 'Website',
    preferredDate: lead?.preferredDate || '',
    preferredTime: lead?.preferredTime || 'Morning',
    notes: lead?.notes || ''
  });

  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    if (!lead) {
      const timer = setTimeout(() => setNotFound(true), 2000);
      return () => clearTimeout(timer);
    } else {
      setNotFound(false);
    }
  }, [lead]);

  if (!lead) {
    if (notFound) {
      return <div className="text-white p-6">Lead not found</div>;
    }
    return (
      <div className="flex flex-col items-center justify-center p-12 text-neutral-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
        <p>Loading lead details...</p>
      </div>
    );
  }

  const handleStatusChange = (status: any) => {
    updateRecord('leads', lead.id, { status });
  };

  const handleDelete = () => {
    deleteRecord('leads', lead.id);
    navigate('/admin/leads', { replace: true });
  };

  const relatedEstimates = data.estimates.filter(est => est.leadId === lead.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateRecord('leads', lead.id, editFormData);
    setIsEditOpen(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-4 mb-4">
        <div className="flex items-center w-full sm:w-auto">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/leads')}>
            <ArrowLeft className="h-5 w-5" />
            </Button>
            <h2 className="text-2xl font-bold ml-2">Lead Details</h2>
        </div>
        <div className="flex-1"></div>
        <div className="flex space-x-2">
          {lead.status !== 'Won' && lead.status !== 'Lost' && (
            <Button variant="outline" onClick={() => navigate('/admin/estimates', { state: { creatingFromLead: true, lead: lead } })} className="border-red-600 text-red-500 hover:bg-red-600/10 hover:text-red-400">
               Create Estimate
            </Button>
          )}
          <Button variant="secondary" size="icon" onClick={() => setIsEditOpen(true)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="danger" size="icon" onClick={handleDelete}>
            <Trash className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Dialog isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Lead">
        <form onSubmit={handleEditSubmit} className="space-y-6 max-h-[80vh] overflow-y-auto pr-2 custom-scrollbar">
          
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white border-b border-neutral-800 pb-2">Customer Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Full Name</Label>
                <Input required value={editFormData.name} onChange={e=>setEditFormData({...editFormData, name: e.target.value})} />
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input required value={editFormData.phone} onChange={e=>setEditFormData({...editFormData, phone: e.target.value})} />
              </div>
              <div className="md:col-span-2">
                <Label>Email Address</Label>
                <Input type="email" value={editFormData.email} onChange={e=>setEditFormData({...editFormData, email: e.target.value})} />
              </div>
              <div className="md:col-span-2">
                <Label>Service Address</Label>
                <Input required value={editFormData.address} onChange={e=>setEditFormData({...editFormData, address: e.target.value})} />
              </div>
              <div>
                <Label>City</Label>
                <Input value={editFormData.city} onChange={e=>setEditFormData({...editFormData, city: e.target.value})} />
              </div>
              <div>
                <Label>ZIP Code</Label>
                <Input value={editFormData.zipCode} onChange={e=>setEditFormData({...editFormData, zipCode: e.target.value})} />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white border-b border-neutral-800 pb-2 mt-4">Job Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Service Type</Label>
                <select 
                  className="flex h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 mt-1"
                  value={editFormData.serviceType}
                  onChange={e=>setEditFormData({...editFormData, serviceType: e.target.value})}
                >
                  <option>Garage Cleanout</option>
                  <option>Furniture Removal</option>
                  <option>Appliance Removal</option>
                  <option>Construction Debris</option>
                  <option>Yard Waste Removal</option>
                  <option>Full Property Cleanout</option>
                  <option>Hot Tub Removal</option>
                </select>
              </div>
              <div>
                <Label>Estimated Value</Label>
                <select 
                  className="flex h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 mt-1"
                  value={editFormData.estimatedValue}
                  onChange={e=>setEditFormData({...editFormData, estimatedValue: e.target.value})}
                >
                  <option>1/4 Truck</option>
                  <option>1/2 Truck</option>
                  <option>3/4 Truck</option>
                  <option>Full Truck</option>
                </select>
              </div>
              <div>
                <Label>Priority</Label>
                <select 
                  className="flex h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 mt-1"
                  value={editFormData.priority}
                  onChange={e=>setEditFormData({...editFormData, priority: e.target.value})}
                >
                  <option>Low</option>
                  <option>Normal</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </div>
              <div>
                <Label>Lead Source</Label>
                <select 
                  className="flex h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 mt-1"
                  value={editFormData.leadSource}
                  onChange={e=>setEditFormData({...editFormData, leadSource: e.target.value})}
                >
                  <option>Website</option>
                  <option>Google Ads</option>
                  <option>Facebook</option>
                  <option>Referral</option>
                  <option>Yelp</option>
                  <option>Phone Call</option>
                </select>
              </div>
              <div>
                <Label>Preferred Date</Label>
                <Input type="date" value={editFormData.preferredDate} onChange={e=>setEditFormData({...editFormData, preferredDate: e.target.value})} />
              </div>
              <div>
                <Label>Preferred Time</Label>
                <select 
                  className="flex h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 mt-1"
                  value={editFormData.preferredTime}
                  onChange={e=>setEditFormData({...editFormData, preferredTime: e.target.value})}
                >
                  <option>Morning</option>
                  <option>Afternoon</option>
                  <option>Evening</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <Label>Notes</Label>
            <Textarea 
              className="h-24"
              value={editFormData.notes} 
              onChange={e=>setEditFormData({...editFormData, notes: e.target.value})} 
            />
          </div>

          <Button type="submit" className="w-full mt-4">Save Changes</Button>
        </form>
      </Dialog>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Customer Information</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-neutral-500 mb-1">Full Name</p>
                            <p className="font-medium">{lead.name}</p>
                        </div>
                        <div>
                            <p className="text-neutral-500 mb-1">Phone Number</p>
                            <p className="font-medium">{lead.phone}</p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-neutral-500 mb-1">Email</p>
                            <p className="font-medium">{lead.email || 'N/A'}</p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-neutral-500 mb-1">Address</p>
                            <p className="font-medium">
                                {lead.address}
                                {lead.city ? `, ${lead.city}` : ''}
                                {lead.zipCode ? ` ${lead.zipCode}` : ''}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Job Information</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-neutral-500 mb-1">Service Type</p>
                            <p className="font-medium">{lead.serviceType}</p>
                        </div>
                        <div>
                            <p className="text-neutral-500 mb-1">Estimated Value</p>
                            <p className="font-medium">{lead.estimatedValue || 'N/A'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Scheduling</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-neutral-500 mb-1">Preferred Date</p>
                            <p className="font-medium">{lead.preferredDate ? format(parseISO(lead.preferredDate), 'PPP') : 'Not specified'}</p>
                        </div>
                        <div>
                            <p className="text-neutral-500 mb-1">Preferred Time</p>
                            <p className="font-medium">{lead.preferredTime || 'Not specified'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Notes</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="bg-neutral-950 p-4 rounded-lg text-neutral-300 text-sm border border-neutral-900 border-dashed">
                        {lead.notes || 'No notes provided for this lead.'}
                    </div>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>Linked Estimates</CardTitle>
                </CardHeader>
                <CardContent>
                    {relatedEstimates.length > 0 ? (
                        <div className="space-y-4">
                            {relatedEstimates.map(est => (
                                <div key={est.id} className="flex justify-between items-center p-4 bg-neutral-900 border border-neutral-800 rounded-lg">
                                    <div>
                                        <p className="font-medium text-white">{est.estimateNumber}</p>
                                        <p className="text-sm text-neutral-500">Created: {format(parseISO(est.createdAt), 'MMM d, yyyy')}</p>
                                    </div>
                                    <div className="text-right flex items-center space-x-4">
                                        <Badge variant={est.status === 'Draft' ? 'default' : est.status === 'Sent' ? 'info' : est.status === 'Approved' ? 'success' : 'danger'}>{est.status}</Badge>
                                        <Button variant="ghost" size="sm" onClick={() => navigate(`/admin/estimates/${est.id}`)}>
                                            View
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-neutral-500 bg-neutral-950 p-4 rounded-lg border border-neutral-900 border-dashed">
                            No estimates have been created for this lead yet.
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Photos</CardTitle>
                        <Button variant="outline" size="sm">
                            <UploadCloud className="w-4 h-4 mr-2" />
                            Upload
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {lead.photos && lead.photos.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {lead.photos.map((photo, i) => (
                                <div key={i} className="aspect-square rounded-lg bg-neutral-900 border border-neutral-800 overflow-hidden">
                                     <img src={photo} alt={`Lead photo ${i+1}`} className="w-full h-full object-cover" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-neutral-500 bg-neutral-950/50 rounded-lg border border-neutral-900 border-dashed">
                            No photos uploaded yet.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>

        <div className="md:col-span-1 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Lead Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <p className="text-neutral-500 text-sm mb-2">Current Status</p>
                        <div className="flex justify-between items-center bg-neutral-900 p-3 rounded-lg border border-neutral-800">
                            <Badge variant={lead.status === 'New' ? 'warning' : lead.status === 'Won' ? 'success' : 'default'} className="text-sm px-3 py-1">
                                {lead.status}
                            </Badge>
                        </div>
                    </div>
                    
                    <div>
                        <p className="text-neutral-500 text-sm mb-2">Priority</p>
                        <Badge variant={lead.priority === 'Urgent' ? 'danger' : lead.priority === 'High' ? 'warning' : 'outline'} className="text-sm px-3 py-1">
                            {lead.priority || 'Normal'}
                        </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                        <div>
                            <p className="text-neutral-500 mb-1">Lead Source</p>
                            <p className="font-medium text-white">{lead.leadSource}</p>
                        </div>
                        <div>
                            <p className="text-neutral-500 mb-1">Created</p>
                            <p className="font-medium text-white">{format(parseISO(lead.createdAt), 'MMM d, yyyy')}</p>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-neutral-800">
                        <p className="text-neutral-500 mb-3 text-sm">Update Status</p>
                        <div className="flex flex-col gap-2">
                            {['New', 'Contacted', 'Quoted', 'Won', 'Lost'].map(status => (
                                <Button 
                                    key={status} 
                                    variant={lead.status === status ? 'secondary' : 'outline'}
                                    className="justify-start w-full"
                                    onClick={() => handleStatusChange(status)}
                                >
                                    {lead.status === status ? <Check className="w-4 h-4 mr-2" /> : <div className="w-4 h-4 mr-2" />}
                                    {status}
                                </Button>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Activity Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-neutral-800 before:to-transparent">
                        <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                             <div className="flex items-center justify-center w-4 h-4 rounded-full border border-white bg-neutral-900 text-neutral-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 ml-[1px]"></div>
                             <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] ml-4">
                                <div className="flex flex-col">
                                    <span className="font-medium text-sm text-white">Lead Created</span>
                                    <span className="text-xs text-neutral-500">{format(parseISO(lead.createdAt), 'MMM d, yyyy h:mm a')}</span>
                                </div>
                             </div>
                        </div>
                        {relatedEstimates.map(est => (
                            <div key={est.id + '-timeline'} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                                <div className="flex items-center justify-center w-4 h-4 rounded-full border border-red-500 bg-neutral-900 text-neutral-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 ml-[1px]"></div>
                                <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] ml-4">
                                    <div className="flex flex-col">
                                        <span className="font-medium text-sm text-white">Estimate {est.status}</span>
                                        <span className="text-xs text-neutral-500">{format(parseISO(est.createdAt), 'MMM d, yyyy h:mm a')}</span>
                                        <span className="text-xs text-neutral-400">{est.estimateNumber} - {formatCurrency(est.price)}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
