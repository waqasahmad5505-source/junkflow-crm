import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/DataContext';
import { Card, CardContent, Button, Label, Input, Dialog } from '../../components/ui';
import { format, parseISO, isBefore, isAfter, startOfToday } from 'date-fns';
import { ChevronLeft, ChevronRight, Filter, Calendar as CalendarIcon, XCircle, AlertCircle, Phone, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { Job, JobStatus } from '../../types';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

export default function Schedule() {
  const { data, updateRecord, addRecord } = useAppStore();
  const navigate = useNavigate();
  const calendarRef = useRef<FullCalendar>(null);
  
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Create Job Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newJobDate, setNewJobDate] = useState('');
  const [newJobStartTime, setNewJobStartTime] = useState('');
  const [newJobEndTime, setNewJobEndTime] = useState('');
  const [newJobCustomerId, setNewJobCustomerId] = useState('');
  const [newJobService, setNewJobService] = useState('');
  const [newJobTechnician, setNewJobTechnician] = useState('');
  const [newJobStatus, setNewJobStatus] = useState<JobStatus>('Scheduled');
  const [newJobNotes, setNewJobNotes] = useState('');
  const [isSavingJob, setIsSavingJob] = useState(false);
  
  const lastClickRef = useRef<{time: number, dateStr: string} | null>(null);

  const handleDateClick = (arg: any) => {
    const now = new Date().getTime();
    const last = lastClickRef.current;
    
    // Check if the click happened within 500ms of the last click.
    // We removed the strict `last.dateStr === arg.dateStr` check because in a dense
    // time grid (15-min snap intervals), a slight mouse movement during a double-click
    // can snap the second click to an adjacent time slot, changing the dateStr and breaking detection.
    if (last && now - last.time < 500) {
      // double click
      lastClickRef.current = null;
      const dateObj = arg.date;
      setNewJobDate(format(dateObj, 'yyyy-MM-dd'));
      setNewJobStartTime(format(dateObj, 'HH:mm'));
      
      const endDate = new Date(dateObj);
      endDate.setHours(endDate.getHours() + 2);
      setNewJobEndTime(format(endDate, 'HH:mm'));
      
      setNewJobCustomerId('');
      setNewJobService('');
      setNewJobTechnician('');
      setNewJobStatus('Scheduled');
      setNewJobNotes('');
      setIsCreateModalOpen(true);
    } else {
      lastClickRef.current = { time: now, dateStr: arg.dateStr };
    }
  };

  const handleCreateJob = async () => {
    if (!newJobCustomerId) return toast.error("Customer is required");
    if (!newJobDate) return toast.error("Scheduled Date is required");
    if (!newJobStartTime) return toast.error("Start Time is required");
    if (!newJobService) return toast.error("Service is required");

    setIsSavingJob(true);
    const tid = toast.loading('Creating Job...');

    try {
      const customer = data.customers.find(c => c.id === newJobCustomerId);
      const newId = `J${Date.now()}`;
      const nextNum = Math.max(2001, data.jobs.length ? parseInt(data.jobs[0].jobNumber.replace(data.settings.jobPrefix, '')) + 1 : 2001) || 2001;
      
      const startStr = `${newJobDate}T${newJobStartTime}:00`;
      let endStr = undefined;
      if (newJobEndTime) {
         endStr = `${newJobDate}T${newJobEndTime}:00`;
      }

      await addRecord('jobs', {
        id: newId,
        jobNumber: `${data.settings.jobPrefix}${nextNum}`,
        customerId: newJobCustomerId,
        customerName: customer ? `${customer.firstName} ${customer.lastName}` : 'Unknown',
        address: customer?.address || '',
        city: customer?.city || '',
        state: customer?.state || '',
        zip_code: customer?.zipCode || '',
        scheduledDate: newJobDate,
        arrivalTime: newJobStartTime,
        completedAt: endStr ? new Date(endStr).toISOString() : undefined,
        serviceName: newJobService,
        notes: newJobNotes,
        status: newJobStatus,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      } as any);

      toast.success('Job Created!', { id: tid });
      setIsCreateModalOpen(false);
    } catch (e) {
      toast.error('Failed to create job', { id: tid });
    } finally {
      setIsSavingJob(false);
    }
  };

  const getStatusColorHex = (status: JobStatus) => {
    switch (status) {
      case 'Scheduled': return '#ca8a04'; // yellow-600
      case 'Dispatched': return '#ea580c'; // orange-600
      case 'On Route': return '#9333ea'; // purple-600
      case 'In Progress': return '#2563eb'; // blue-600
      case 'Completed': return '#16a34a'; // green-600
      case 'Cancelled': return '#dc2626'; // red-600
      default: return '#525252'; // neutral-600
    }
  };

  const getStatusColorCls = (status: JobStatus) => {
    switch (status) {
      case 'Scheduled': return 'bg-yellow-600 text-white';
      case 'Dispatched': return 'bg-orange-600 text-white';
      case 'On Route': return 'bg-purple-600 text-white';
      case 'In Progress': return 'bg-blue-600 text-white';
      case 'Completed': return 'bg-green-600 text-white';
      case 'Cancelled': return 'bg-red-600 text-white';
      default: return 'bg-neutral-600 text-white';
    }
  };

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const filteredJobs = useMemo(() => {
    return data.jobs.filter(job => {
      if (filterStatus && job.status !== filterStatus) return false;
      return true;
    });
  }, [data.jobs, filterStatus]);

  const events = useMemo(() => {
    return filteredJobs.map(job => {
      // Ensure we have a valid time format like HH:mm
      let t = job.time || '08:00';
      if (t.length === 5) {
        t += ':00';
      } else if (t.length < 5) {
        t = '08:00:00';
      }
      const startStr = `${job.date || todayStr}T${t}`;
      let endStr;
      
      if (job.completedAt) {
        // completedAt may be a full ISO string. Make sure it's valid.
        endStr = job.completedAt;
      } else {
        // Default to 2 hours duration
        const startDate = new Date(startStr);
        if (!isNaN(startDate.getTime())) {
            startDate.setHours(startDate.getHours() + 2);
            endStr = startDate.toISOString();
        } else {
            endStr = undefined;
        }
      }

      return {
        id: job.id,
        title: `${data.customers.find(c => c.id === job.customerId)?.name || 'Unknown'} - ${job.services?.join(', ') || 'Service'}`,
        start: startStr,
        end: endStr,
        backgroundColor: getStatusColorHex(job.status),
        borderColor: 'transparent',
        extendedProps: job
      };
    });
  }, [filteredJobs]);

  const handleEventChange = async (changeInfo: any) => {
    const { event, revert } = changeInfo;
    const jobId = event.id;
    
    // We get native Date objects here
    const newStart = event.start;
    const newEnd = event.end;

    // Use date-fns format to get local timezone representation
    const newDate = format(newStart, 'yyyy-MM-dd');
    const newTime = format(newStart, 'HH:mm');
    const newCompletedAt = newEnd ? newEnd.toISOString() : undefined;
    
    const toastId = toast.loading('Updating schedule...');
    try {
      await updateRecord('jobs', jobId, {
        date: newDate,
        time: newTime,
        completedAt: newCompletedAt
      } as any);
      toast.success('Schedule updated!', { id: toastId });
    } catch (e) {
      toast.error('Failed to update schedule.', { id: toastId });
      revert();
    }
  };

  const overdueJobs = data.jobs.filter(j => j.status !== 'Completed' && j.status !== 'Cancelled' && j.date && isBefore(parseISO(j.date), startOfToday()));
  const todayJobs = data.jobs.filter(j => j.date === todayStr);
  const upcomingJobs = data.jobs.filter(j => j.status === 'Scheduled' && j.date && isAfter(parseISO(j.date), startOfToday())).sort((a,b) => (a.date || '').localeCompare(b.date || '')).slice(0, 5);

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-8rem)] min-h-[650px] overflow-hidden gap-4 relative">
      <div className="flex-1 flex flex-col space-y-4 overflow-y-auto custom-scrollbar pr-1 min-h-0 pb-8">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
          <div className="flex items-center space-x-4">
            <h2 className="text-2xl font-bold">Dispatch Calendar</h2>
          </div>
          <div className="flex items-center space-x-2 bg-neutral-900 border border-neutral-800 p-1 rounded-md w-full md:w-auto">
             <Filter className="w-5 h-5 text-neutral-500 ml-2 mr-1 shrink-0" />
             <select 
               className="h-8 rounded border-none bg-neutral-900 px-2 py-1 text-sm text-white focus-visible:outline-none w-full"
               value={filterStatus}
               onChange={e => setFilterStatus(e.target.value)}
             >
                <option value="">All Statuses</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Dispatched">Dispatched</option>
                <option value="On Route">On Route</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
             </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
          <Card className="border-red-900 overflow-hidden">
             <div className="bg-red-900/20 px-4 py-2 border-b border-red-900 flex justify-between items-center text-red-500 font-semibold text-sm">
               <div className="flex items-center"><AlertCircle className="w-4 h-4 mr-2" /> Overdue ({overdueJobs.length})</div>
             </div>
             <div className="p-2 space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
               {overdueJobs.length > 0 ? overdueJobs.map(j => (
                 <div key={j.id} onClick={() => setSelectedJobId(j.id)} className="text-xs p-2 bg-neutral-900 hover:bg-neutral-800 rounded cursor-pointer border border-neutral-800 truncate text-neutral-300">
                    <span className="text-red-400 font-bold mr-1">{j.date}</span> {j.customerName} - {j.services?.join(', ')}
                 </div>
               )) : <div className="text-xs text-neutral-500 p-2">No overdue jobs.</div>}
             </div>
          </Card>
          <Card className="border-blue-900 overflow-hidden">
             <div className="bg-blue-900/20 px-4 py-2 border-b border-blue-900 flex justify-between items-center text-blue-400 font-semibold text-sm">
               <div className="flex items-center"><CalendarIcon className="w-4 h-4 mr-2" /> Today's Jobs ({todayJobs.length})</div>
             </div>
             <div className="p-2 space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
               {todayJobs.length > 0 ? todayJobs.map(j => (
                 <div key={j.id} onClick={() => setSelectedJobId(j.id)} className="text-xs p-2 bg-neutral-900 hover:bg-neutral-800 rounded cursor-pointer border border-neutral-800 truncate text-neutral-300">
                    <span className="text-blue-400 font-bold mr-1">{j.time}</span> {j.customerName} - {j.services?.join(', ')}
                 </div>
               )) : <div className="text-xs text-neutral-500 p-2">No jobs today.</div>}
             </div>
          </Card>
          <Card className="border-neutral-800 overflow-hidden">
             <div className="bg-neutral-900 px-4 py-2 border-b border-neutral-800 flex justify-between items-center text-neutral-400 font-semibold text-sm">
               <div className="flex items-center"><CalendarIcon className="w-4 h-4 mr-2" /> Upcoming Jobs</div>
             </div>
             <div className="p-2 space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
               {upcomingJobs.length > 0 ? upcomingJobs.map(j => (
                 <div key={j.id} onClick={() => setSelectedJobId(j.id)} className="text-xs p-2 bg-neutral-900 hover:bg-neutral-800 rounded cursor-pointer border border-neutral-800 truncate text-neutral-300">
                    <span className="text-neutral-400 font-bold mr-1">{j.date}</span> {j.customerName} - {j.services?.join(', ')}
                 </div>
               )) : <div className="text-xs text-neutral-500 p-2">No upcoming jobs.</div>}
             </div>
          </Card>
        </div>

        <Card className="flex-1 overflow-hidden flex flex-col min-h-[500px]">
          <CardContent className="p-4 flex-1 flex flex-col overflow-hidden relative">
             <style dangerouslySetInnerHTML={{__html: `
                .fc .fc-toolbar {
                   flex-wrap: wrap;
                   gap: 0.5rem;
                }
                .fc-toolbar-chunk {
                   display: flex;
                   flex-wrap: wrap;
                   gap: 0.5rem;
                   justify-content: center;
                }
                .fc-theme-standard td, .fc-theme-standard th {
                   border-color: #262626 !important;
                }
                .fc .fc-toolbar-title {
                   font-size: 1.25rem !important;
                   font-weight: bold;
                }
                .fc-button-primary {
                   background-color: #171717 !important;
                   border-color: #262626 !important;
                   color: #a3a3a3 !important;
                }
                .fc-button-primary:hover {
                   background-color: #262626 !important;
                   color: white !important;
                }
                .fc-button-active {
                   background-color: #404040 !important;
                   color: white !important;
                }
                .fc-col-header-cell {
                   background-color: #171717 !important;
                   padding: 4px 0 !important;
                }
                .fc-timegrid-slot {
                   height: 3rem !important; /* give space for dropping */
                }
                .fc-event {
                   cursor: pointer;
                   padding: 2px 4px;
                   box-shadow: 0 1px 2px rgba(0,0,0,0.5);
                }
                .fc-event-main {
                   font-size: 0.75rem;
                   font-weight: 500;
                   line-height: 1.2;
                }
                .fc .fc-timegrid-now-indicator-line {
                   border-color: #ef4444;
                }
             `}} />
             <FullCalendar
               ref={calendarRef}
               plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
               initialView="timeGridWeek"
               headerToolbar={{
                 left: 'prev,next today',
                 center: 'title',
                 right: 'dayGridMonth,timeGridWeek,timeGridDay'
               }}
               events={events}
               editable={true} // enables dragging and resizing
               droppable={true}
               eventDrop={handleEventChange}
               eventResize={handleEventChange}
               dateClick={handleDateClick}
               eventClick={(info) => {
                 setSelectedJobId(info.event.id);
               }}
               height="100%"
               slotMinTime="06:00:00"
               slotMaxTime="20:00:00"
               allDaySlot={false}
               nowIndicator={true}
               slotDuration="01:00:00"
               snapDuration="00:15:00"
             />
          </CardContent>
        </Card>
      </div>

      {selectedJobId && (() => {
         const sJob = data.jobs.find(j => j.id === selectedJobId);
         if (!sJob) return null;
         
         const sCustomer = data.customers.find(c => c.id === sJob.customerId);
         const customerName = sCustomer ? `${sCustomer.firstName} ${sCustomer.lastName}` : sJob.customerName || 'Unknown Customer';
         const customerPhone = sCustomer ? sCustomer.phone : sJob.customerPhone;
         const customerEmail = sCustomer ? sCustomer.email : '';
         const address = sJob.address || (sCustomer ? `${sCustomer.address}, ${sCustomer.city}` : '');

         return (
         <div className="absolute lg:static inset-y-0 right-0 z-20 w-full lg:w-80 shrink-0 border-l border-neutral-800 bg-neutral-950 lg:bg-neutral-900/40 p-4 overflow-y-auto custom-scrollbar flex flex-col h-full shadow-2xl lg:shadow-none transition-transform">
            <div className="flex justify-between items-center mb-6">
               <h3 className="font-bold text-lg text-white">Job Details</h3>
               <button onClick={() => setSelectedJobId(null)} className="p-1 hover:bg-neutral-800 rounded-lg text-neutral-400">
                  <XCircle className="w-5 h-5" />
               </button>
            </div>
            
            <div className="space-y-6 flex-1">
               <div>
                 <div className="text-neutral-500 text-xs font-semibold uppercase tracking-wider mb-2">Customer</div>
                 <div className="font-medium text-white mb-1">{customerName}</div>
                 {customerPhone && <div className="text-sm text-neutral-400 flex items-center mt-1"><Phone className="w-3 h-3 mr-2" /> {customerPhone}</div>}
                 {address && <div className="text-sm text-neutral-400 flex items-start mt-1"><MapPin className="w-3 h-3 mr-2 mt-0.5 shrink-0" /> <span className="flex-1">{address}</span></div>}
               </div>

               <div>
                 <div className="text-neutral-500 text-xs font-semibold uppercase tracking-wider mb-2">Job Information</div>
                 <div className="grid grid-cols-2 gap-y-3 text-sm">
                    <div className="text-neutral-400">Estimate #</div>
                    <div className="text-right font-mono">{sJob.estimateId ? data.estimates.find(e => e.id === sJob.estimateId)?.estimateNumber || '-' : '-'}</div>
                    <div className="text-neutral-400">Status</div>
                    <div className="text-right"><span className={`px-2 py-0.5 rounded text-xs font-bold ${getStatusColorCls(sJob.status)}`}>{sJob.status}</span></div>
                    <div className="text-neutral-400">Date</div>
                    <div className="text-right font-medium text-white">{sJob.date}</div>
                    <div className="text-neutral-400">Time</div>
                    <div className="text-right font-medium text-white">{sJob.time}</div>
                 </div>
               </div>

               <div className="border-t border-neutral-800 pt-4">                 
                 <div className="space-y-3">
                    <div>
                       <div className="text-xs text-neutral-500 mb-1">Internal Notes</div>
                       <div className="text-sm text-neutral-300 whitespace-pre-wrap">{sJob.internalNotes || <span className="text-neutral-600 italic">None</span>}</div>
                    </div>
                 </div>
               </div>
               
               <div className="pt-4 mt-auto border-t border-neutral-800">
                  <Button variant="outline" className="w-full" onClick={() => navigate(`/admin/jobs/${sJob.id}`)}>Open Full Job Details</Button>
               </div>
            </div>
         </div>
         );
      })()}

      <Dialog isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Create Job">
        <div className="p-6 pt-0">
          <div className="space-y-4">
            <div>
              <Label>Customer</Label>
              <select
                className="w-full h-10 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={newJobCustomerId}
                onChange={e => setNewJobCustomerId(e.target.value)}
              >
                <option value="">Select a Customer</option>
                {data.customers.map(c => (
                  <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
                ))}
              </select>
            </div>
            
            <div>
              <Label>Service</Label>
              <Input
                value={newJobService}
                onChange={e => setNewJobService(e.target.value)}
                placeholder="e.g. Full House Clean"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Scheduled Date</Label>
                <Input type="date" value={newJobDate} onChange={e => setNewJobDate(e.target.value)} />
              </div>
              <div>
                <Label>Status</Label>
                <select
                  className="w-full h-10 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newJobStatus}
                  onChange={e => setNewJobStatus(e.target.value as JobStatus)}
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="On Route">On Route</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Time</Label>
                <Input type="time" value={newJobStartTime} onChange={e => setNewJobStartTime(e.target.value)} />
              </div>
              <div>
                <Label>End Time</Label>
                <Input type="time" value={newJobEndTime} onChange={e => setNewJobEndTime(e.target.value)} />
              </div>
            </div>

            <div>
              <Label>Technician</Label>
              <Input
                value={newJobTechnician}
                onChange={e => setNewJobTechnician(e.target.value)}
                placeholder="Assign to..."
              />
            </div>

            <div>
              <Label>Notes</Label>
              <textarea
                className="w-full min-h-[80px] rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={newJobNotes}
                onChange={e => setNewJobNotes(e.target.value)}
                placeholder="Internal notes..."
              />
            </div>
          </div>
          
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateJob} disabled={isSavingJob}>
              {isSavingJob ? 'Creating...' : 'Create Job'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
