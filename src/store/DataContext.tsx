import React, { createContext, useContext, useState, useEffect } from 'react';
import { SystemData, Settings } from '../types';
import { supabase, isSupabasePlaceholder } from '../lib/supabase';
import { useAuth } from './AuthContext';

export const toCamel = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map((v) => toCamel(v));
  } else if (obj !== null && obj !== undefined && obj.constructor === Object) {
    return Object.keys(obj).reduce((result, key) => {
      const camelKey = key.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
      result[camelKey] = toCamel(obj[key]);
      return result;
    }, {} as any);
  }
  return obj;
};

export const toSnake = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map((v) => toSnake(v));
  } else if (obj !== null && obj !== undefined && obj.constructor === Object) {
    return Object.keys(obj).reduce((result, key) => {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      result[snakeKey] = toSnake(obj[key]);
      return result;
    }, {} as any);
  }
  return obj;
};

const defaultSettings: Settings = {
    companyLogo: '',
    companyName: 'JunkFlow Demo Inc.',
    ownerName: 'James Wilson',
    businessEmail: 'contact@junkflow.example.com',
    businessPhone: '(555) 123-4567',
    website: 'https://junkflow.example.com',
    streetAddress: '123 Main St',
    city: 'Springfield',
    state: 'IL',
    zipCode: '62701',
    country: 'USA',
    businessLicense: '',
    taxId: '',
    primaryColor: '#4f46e5',
    invoiceFooterText: 'Thank you for your business!',
    estimateFooterText: 'Estimates are valid for 30 days.',
    companySlogan: 'Fast, reliable junk removal.',
    invoicePrefix: 'INV-',
    startingInvoiceNumber: 1001,
    estimatePrefix: 'EST-',
    jobPrefix: 'JOB-',
    enableTax: true,
    defaultTaxRate: 8.5,
    taxName: 'Sales Tax',
    currency: 'USD',
    currencySymbol: '$',
    decimalFormat: '.',
    thousandsSeparator: ',',
    timezone: 'UTC',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    businessHours: {
      monday: { open: '08:00', close: '18:00', closed: false },
      tuesday: { open: '08:00', close: '18:00', closed: false },
      wednesday: { open: '08:00', close: '18:00', closed: false },
      thursday: { open: '08:00', close: '18:00', closed: false },
      friday: { open: '08:00', close: '18:00', closed: false },
      saturday: { open: '09:00', close: '15:00', closed: false },
      sunday: { open: '09:00', close: '15:00', closed: true },
    },
    services: [],
    paymentMethods: {
      cash: true,
      card: true,
      check: true,
      bankTransfer: false,
      other: false,
    },
    notifications: {
      newLead: true,
      estimateApproved: true,
      jobCompleted: true,
      invoicePaid: true,
      documentUploaded: false,
    },
    theme: 'dark',
    language: 'en',
};

const emptyData: SystemData = {
  leads: [],
  customers: [],
  estimates: [],
  jobs: [],
  invoices: [],
  documents: [],
  settings: defaultSettings
};

interface DataContextType {
  data: SystemData;
  updateData: (newData: Partial<SystemData>) => void;
  addRecord: <K extends Exclude<keyof SystemData, 'settings'>>(collection: K, record: SystemData[K][0]) => Promise<any>;
  updateRecord: <K extends Exclude<keyof SystemData, 'settings'>>(collection: K, id: string, updates: Partial<SystemData[K][0]>) => void;
  deleteRecord: <K extends Exclude<keyof SystemData, 'settings'>>(collection: K, id: string) => void;
  convertLeadToCustomer: (leadId: string) => void;
  approveEstimate: (estimateId: string) => void;
  rejectEstimate: (estimateId: string) => void;
  completeJob: (jobId: string) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<SystemData>(emptyData);
  const [isLoaded, setIsLoaded] = useState(false);
  const { session } = useAuth();

  const fetchAllData = async () => {
    if (isSupabasePlaceholder) {
      setData(emptyData);
      setIsLoaded(true);
      return;
    }
    try {
      const [
        { data: leads },
        { data: customers },
        { data: services },
        { data: estimates },
        { data: estimateItems },
        { data: jobs },
        { data: invoices },
        { data: invoiceItems },
        { data: documents },
        { data: businessSettings },
      ] = await Promise.all([
        supabase.from('leads').select('*').order('created_at', { ascending: false }),
        supabase.from('customers').select('*').order('created_at', { ascending: false }),
        supabase.from('services').select('*').order('created_at', { ascending: false }),
        supabase.from('estimates').select('*, customers(first_name, last_name, email, phone, address, city, state, zip_code)').order('created_at', { ascending: false }),
        supabase.from('estimate_items').select('*'),
        supabase.from('jobs').select('*').order('created_at', { ascending: false }),
        supabase.from('invoices').select('*').order('created_at', { ascending: false }),
        supabase.from('invoice_items').select('*'),
        supabase.from('documents').select('*').order('created_at', { ascending: false }),
        supabase.from('business_settings').select('*').maybeSingle(),
      ]);

      const camelLeads = toCamel(leads || []).map((l: any) => ({
        ...l,
        name: [l.firstName, l.lastName].filter(Boolean).join(' ') || 'Unknown',
        serviceType: l.serviceName || 'Unknown',
        leadSource: l.source || 'Website'
      }));
      const camelCustomers = toCamel(customers || []).map((c: any) => ({
        ...c,
        name: c.name || [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Unknown'
      }));
      
      const camelEstimateItems = toCamel(estimateItems || []);
      const camelEstimates = toCamel(estimates || []).map((e: any) => {
         const lead = camelLeads.find((l: any) => l.id === e.leadId);
         const customer = camelCustomers.find((c: any) => c.id === e.customerId);
         const joinedCustomer = e.customers;
         return {
             ...e,
             services: e.serviceName ? e.serviceName.split(', ') : [],
             customerName: joinedCustomer ? [joinedCustomer.firstName, joinedCustomer.lastName].filter(Boolean).join(' ') : (customer?.name || lead?.name || 'Unknown'),
             customerEmail: joinedCustomer?.email || customer?.email || lead?.email || '',
             customerPhone: joinedCustomer?.phone || customer?.phone || lead?.phone || '',
             customerAddress: joinedCustomer?.address || customer?.address || lead?.address || '',
             price: e.total,
             expirationDate: e.expiryDate,
             items: camelEstimateItems.filter((i: any) => i.estimateId === e.id)
         };
      });

      const camelInvoiceItems = toCamel(invoiceItems || []);
      const camelInvoices = toCamel(invoices || []).map((i: any) => ({
         ...i,
         date: i.issueDate,
         internalNotes: i.notes,
         items: camelInvoiceItems.filter((item: any) => item.invoiceId === i.id)
      }));

      const camelJobs = toCamel(jobs || []).map((j: any) => {
         const sCustomer = camelCustomers.find((c: any) => c.id === j.customerId);
         return {
             ...j,
             date: j.scheduledDate,
             time: j.arrivalTime,
             services: Array.isArray(j.services) ? j.services : (j.serviceName ? j.serviceName.split(', ') : []),
             customerName: sCustomer ? `${sCustomer.firstName} ${sCustomer.lastName}` : j.customerName || 'Unknown Customer',
             customerPhone: sCustomer?.phone || j.customerPhone,
             address: j.address || (sCustomer ? `${sCustomer.address}, ${sCustomer.city}` : '')
         };
      });
      const camelServices = toCamel(services || []);
      const camelDocuments = toCamel(documents || []).map((d: any) => ({
          ...d,
          originalFileName: d.originalName || d.fileName,
          storageUrl: d.fileUrl || d.storagePath,
          fileType: d.mimeType || 'unknown',
          categoryId: d.category || 'Other Files',
          storagePath: d.storagePath
      }));

      const camelBusinessSettings = businessSettings ? toCamel(businessSettings) : {};
      
      const settings = { 
        ...defaultSettings, 
        services: camelServices,
        companyName: camelBusinessSettings.companyName || defaultSettings.companyName,
        companyLogo: camelBusinessSettings.logoUrl || camelBusinessSettings.companyLogo || defaultSettings.companyLogo,
        ownerName: camelBusinessSettings.ownerName || defaultSettings.ownerName,
        businessEmail: camelBusinessSettings.businessEmail || defaultSettings.businessEmail,
        businessPhone: camelBusinessSettings.businessPhone || defaultSettings.businessPhone,
        website: camelBusinessSettings.website || defaultSettings.website,
        streetAddress: camelBusinessSettings.streetAddress || defaultSettings.streetAddress,
        city: camelBusinessSettings.city || defaultSettings.city,
        state: camelBusinessSettings.state || defaultSettings.state,
        zipCode: camelBusinessSettings.zipCode || defaultSettings.zipCode,
        country: camelBusinessSettings.country || defaultSettings.country,
        businessLicense: camelBusinessSettings.businessLicense || defaultSettings.businessLicense,
        taxId: camelBusinessSettings.taxId || defaultSettings.taxId,
        
        primaryColor: camelBusinessSettings.primaryColor || defaultSettings.primaryColor,
        invoiceFooterText: camelBusinessSettings.invoiceFooterText || defaultSettings.invoiceFooterText,
        estimateFooterText: camelBusinessSettings.estimateFooterText || defaultSettings.estimateFooterText,
        companySlogan: camelBusinessSettings.companySlogan || defaultSettings.companySlogan,
        
        invoicePrefix: camelBusinessSettings.invoicePrefix || defaultSettings.invoicePrefix,
        startingInvoiceNumber: camelBusinessSettings.startingInvoiceNumber || defaultSettings.startingInvoiceNumber,
        estimatePrefix: camelBusinessSettings.estimatePrefix || defaultSettings.estimatePrefix,
        jobPrefix: camelBusinessSettings.jobPrefix || defaultSettings.jobPrefix,
        
        enableTax: camelBusinessSettings.enableTax !== undefined ? camelBusinessSettings.enableTax : defaultSettings.enableTax,
        defaultTaxRate: camelBusinessSettings.taxRate !== undefined ? camelBusinessSettings.taxRate : (camelBusinessSettings.defaultTaxRate !== undefined ? camelBusinessSettings.defaultTaxRate : defaultSettings.defaultTaxRate),
        taxName: camelBusinessSettings.taxName || defaultSettings.taxName,
        
        currency: camelBusinessSettings.currency || defaultSettings.currency,
        currencySymbol: camelBusinessSettings.currencySymbol || defaultSettings.currencySymbol,
        decimalFormat: camelBusinessSettings.decimalFormat || defaultSettings.decimalFormat,
        thousandsSeparator: camelBusinessSettings.thousandsSeparator || defaultSettings.thousandsSeparator,
        
        timezone: camelBusinessSettings.timezone || defaultSettings.timezone,
        dateFormat: camelBusinessSettings.dateFormat || defaultSettings.dateFormat,
        timeFormat: camelBusinessSettings.timeFormat || defaultSettings.timeFormat,
        
        businessHours: camelBusinessSettings.businessHours || defaultSettings.businessHours,
      };

      setData({
        leads: camelLeads,
        customers: camelCustomers,
        estimates: camelEstimates,
        jobs: camelJobs,
        invoices: camelInvoices,
        documents: camelDocuments, 
        settings,
      });
    } catch (err) {
      console.error('Error fetching from Supabase', err);
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    fetchAllData();

const channel = supabase.channel('db-estimates')
  .on(
    'postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'estimates' },
    (payload) => {
      console.log('Realtime estimate update:', payload);
      setData(prev => ({
        ...prev,
        estimates: prev.estimates.map(e =>
          e.id === payload.new.id ? { ...e, status: payload.new.status, updatedAt: payload.new.updated_at } : e
        )
      }));
    }
  )
  .subscribe((status) => {
    console.log('Realtime subscription status:', status);
  });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session]);

  const updateData = async (newData: Partial<SystemData>) => {
    if (newData.settings) {
       const settingsToSave = newData.settings;
       
       if (settingsToSave.services) {
           const newServices = settingsToSave.services;
           const oldServices = data.settings.services || [];
           
           const deleted = oldServices.filter(o => !newServices.find(n => n.id === o.id));
           for (const d of deleted) {
               await supabase.from('services').delete().eq('id', d.id);
           }
           
           if (newServices.length > 0) {
               const toInsert = newServices.map(s => ({
                   ...s,
                   user_id: session?.user?.id
               }));
               await supabase.from('services').upsert(toSnake(toInsert));
           }
       }

       // Save business settings
       const { data: { user } } = await supabase.auth.getUser();
       if (user) {
           const businessSettingsPayload = {
               user_id: user.id,
               company_name: settingsToSave.companyName,
               owner_name: settingsToSave.ownerName,
               logo_url: settingsToSave.companyLogo,
               business_email: settingsToSave.businessEmail,
               business_phone: settingsToSave.businessPhone,
               website: settingsToSave.website,
               street_address: settingsToSave.streetAddress,
               city: settingsToSave.city,
               state: settingsToSave.state,
               zip_code: settingsToSave.zipCode,
               country: settingsToSave.country,
               business_license: settingsToSave.businessLicense,
               tax_id: settingsToSave.taxId,
               primary_color: settingsToSave.primaryColor,
               invoice_footer_text: settingsToSave.invoiceFooterText,
               estimate_footer_text: settingsToSave.estimateFooterText,
               company_slogan: settingsToSave.companySlogan,
               invoice_prefix: settingsToSave.invoicePrefix,
               starting_invoice_number: settingsToSave.startingInvoiceNumber,
               estimate_prefix: settingsToSave.estimatePrefix,
               job_prefix: settingsToSave.jobPrefix,
               enable_tax: settingsToSave.enableTax,
               tax_rate: settingsToSave.defaultTaxRate,
               tax_name: settingsToSave.taxName,
               currency: settingsToSave.currency,
               currency_symbol: settingsToSave.currencySymbol,
               decimal_format: settingsToSave.decimalFormat,
               thousands_separator: settingsToSave.thousandsSeparator,
               timezone: settingsToSave.timezone,
               date_format: settingsToSave.dateFormat,
               time_format: settingsToSave.timeFormat,
               business_hours: settingsToSave.businessHours,
           };

           const { error } = await supabase
               .from('business_settings')
               .upsert(businessSettingsPayload, { onConflict: 'user_id' });

           if (error) {
               console.error("Error saving business settings:", error);
               throw new Error(error.message);
           }
       }
    }
    
    setData((prev) => ({ ...prev, ...newData }));
    await fetchAllData();
  };

  const addRecord = async <K extends Exclude<keyof SystemData, 'settings'>>(collection: K, record: any) => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
        alert("Authentication session expired");
        window.location.href = '/login';
        return;
    }

    let items = null;
    let itemsTable = null;
    let recordToSave = { ...record, user_id: user.id };
    delete recordToSave.id; // Always let Supabase generate a valid UUID/ID for new records

    if (collection === 'documents') {
        const allowedDocumentKeys = [
            'customer_id', 'job_id', 'invoice_id', 'file_name', 'original_name', 
            'storage_path', 'file_url', 'file_size', 'mime_type', 'category', 'notes', 'created_at'
        ];
        
        recordToSave.customer_id = recordToSave.customerId;
        recordToSave.job_id = recordToSave.jobId;
        recordToSave.invoice_id = recordToSave.invoiceId;
        recordToSave.file_name = recordToSave.fileName;
        recordToSave.original_name = recordToSave.originalFileName;
        recordToSave.file_url = recordToSave.storageUrl;
        recordToSave.storage_path = recordToSave.storagePath || recordToSave.storageUrl;
        recordToSave.file_size = recordToSave.fileSize;
        recordToSave.mime_type = recordToSave.fileType;
        recordToSave.category = recordToSave.categoryId;
        
        for (const key of Object.keys(recordToSave)) {
            if (!allowedDocumentKeys.includes(key)) {
                delete recordToSave[key];
            }
        }
    }

    if (collection === 'leads') {
        const [firstName, ...lastNames] = (recordToSave.name || '').split(' ');
        recordToSave.firstName = firstName || '';
        recordToSave.lastName = lastNames.join(' ');
        recordToSave.serviceName = recordToSave.serviceType;
        recordToSave.source = recordToSave.leadSource;
        delete recordToSave.name;
        delete recordToSave.serviceType;
        delete recordToSave.leadSource;
        delete recordToSave.preferredDate;
        delete recordToSave.preferredTime;
        delete recordToSave.photos;
        
        if ('estimatedValue' in recordToSave) {
            const parsed = Number(recordToSave.estimatedValue);
            recordToSave.estimatedValue = isNaN(parsed) ? null : parsed;
        }

        const validPriorities = ['Low', 'Normal', 'High', 'Urgent'];
        if (recordToSave.priority === 'Medium') {
            recordToSave.priority = 'Normal';
        } else if (!validPriorities.includes(recordToSave.priority)) {
            recordToSave.priority = 'Normal'; // Fallback
        }

        const validStatuses = ['New', 'Contacted', 'Quoted', 'Won', 'Lost'];
        if (recordToSave.status === 'Open' || recordToSave.status === 'Pending' || recordToSave.status === 'Lead' || recordToSave.status === 'New Lead') {
            recordToSave.status = 'New';
        } else if (!validStatuses.includes(recordToSave.status)) {
            recordToSave.status = 'New'; // Fallback
        }
    }

    if (collection === 'estimates') {
        if (recordToSave.items) {
            items = recordToSave.items;
            itemsTable = 'estimate_items';
        }

        if (recordToSave.services && Array.isArray(recordToSave.services)) {
            recordToSave.serviceName = recordToSave.services.join(', ');
        }

        recordToSave.total = recordToSave.price || recordToSave.total;
        recordToSave.expiryDate = recordToSave.expirationDate || recordToSave.expiryDate;
        
        const allowedEstimateKeys = [
            'id', 'createdAt', 'updatedAt', 'userId', 'user_id', 'leadId', 'customerId', 
            'estimateNumber', 'status', 'issueDate', 'expiryDate', 'serviceName', 
            'subtotal', 'discount', 'tax', 'total', 'notes'
        ];

        for (const key of Object.keys(recordToSave)) {
             if (!allowedEstimateKeys.includes(key)) {
                 delete recordToSave[key];
             }
        }

        if (!recordToSave.status) recordToSave.status = "Draft";
        if (recordToSave.discount === undefined || recordToSave.discount === null) recordToSave.discount = 0;
        if (recordToSave.tax === undefined || recordToSave.tax === null) recordToSave.tax = 0;
        if (!recordToSave.notes) recordToSave.notes = "";
        if (!recordToSave.issueDate) recordToSave.issueDate = new Date().toISOString();
    } else if (collection === 'jobs') {
        const allowedJobKeys = [
            'id', 'createdAt', 'updatedAt', 'userId', 'user_id', 'customerId', 'estimateId',
            'jobNumber', 'serviceName', 'status', 'scheduledDate', 'arrivalTime',
            'completedAt', 'address', 'city', 'state', 'zipCode', 'notes', 'internalNotes'
        ];

        if (recordToSave.services && Array.isArray(recordToSave.services)) {
            recordToSave.serviceName = recordToSave.services.join(', ');
        }

        for (const key of Object.keys(recordToSave)) {
             if (!allowedJobKeys.includes(key)) {
                 delete recordToSave[key];
             }
        }
    } else if (collection === 'invoices') {
        if (recordToSave.items) {
            items = recordToSave.items;
            delete recordToSave.items;
            itemsTable = 'invoice_items';
        }
        
        const allowedInvoiceKeys = [
            'createdAt', 'updatedAt', 'updated_at', 'userId', 'user_id', 'customerId', 'jobId',
            'invoiceNumber', 'status', 'issueDate', 'dueDate',
            'subtotal', 'discount', 'tax', 'total', 'notes'
        ];
        delete recordToSave.id;

        if (recordToSave.date && !recordToSave.issueDate) recordToSave.issueDate = recordToSave.date;
        if (recordToSave.customerNotes || recordToSave.internalNotes) {
            recordToSave.notes = [recordToSave.customerNotes, recordToSave.internalNotes].filter(Boolean).join('\n');
        }

        for (const key of Object.keys(recordToSave)) {
             if (!allowedInvoiceKeys.includes(key)) {
                 delete recordToSave[key];
             }
        }
    }

    const finalPayload = toSnake(recordToSave);
    
    if (collection === 'estimates') {
        console.log("Authenticated User ID", user.id);
        console.log("Lead ID", finalPayload.lead_id);
        console.log("Final Insert Payload", finalPayload);
    } else if (collection === 'leads') {
        console.log("Authenticated User ID", user.id);
        console.log("Final Priority Value:", recordToSave.priority);
        console.log("Lead Payload", finalPayload);
    } else if (collection === 'jobs') {
        console.log("FINAL JOB INSERT PAYLOAD", finalPayload);
    }
    
    const result = await supabase.from(collection).insert(finalPayload).select().single();
    
    if (collection === 'estimates') {
        console.log("Supabase Response", result);
        console.log("Created Estimate ID", result.data?.id);
    } else if (collection === 'leads') {
        console.log(result);
    } else if (collection === 'jobs') {
        console.log("Supabase Response:", result);
    }
    
    const { data: insertedData, error } = result;
    if (error) {
        console.error(`Supabase error inserting into ${collection}:`, error);
        return;
    }

    if (items && itemsTable && insertedData) {
        const itemsToSave = items.map((i: any) => {
            if (collection === 'estimates') {
                return {
                    estimate_id: insertedData.id,
                    service_name: i.name || '',
                    description: i.description || '',
                    quantity: i.quantity || 1,
                    unit_price: i.unitPrice || 0,
                    line_total: i.total || 0
                };
            } else {
                const copy = { ...i };
                delete copy.id; // Let Supabase generate a valid UUID/ID
                return {
                    ...copy,
                    invoiceId: insertedData.id,
                    user_id: session?.user?.id
                };
            }
        });
        await supabase.from(itemsTable).insert(collection === 'estimates' ? itemsToSave : toSnake(itemsToSave));
    }

    await fetchAllData();
    return insertedData;
  };

  const updateRecord = async <K extends Exclude<keyof SystemData, 'settings'>>(collection: K, id: string, updates: any) => {
    let items = null;
    let itemsTable = null;
    let recordToUpdate = { ...updates, updated_at: new Date().toISOString() };

    if (collection === 'documents') {
        const allowedDocumentKeysUpdate = [
            'file_name', 'category', 'notes'
        ];
        
        if (recordToUpdate.fileName !== undefined) recordToUpdate.file_name = recordToUpdate.fileName;
        if (recordToUpdate.categoryId !== undefined) recordToUpdate.category = recordToUpdate.categoryId;
        
        delete recordToUpdate.fileName;
        delete recordToUpdate.categoryId;
        delete recordToUpdate.updated_at;
        
        for (const key of Object.keys(recordToUpdate)) {
            if (!allowedDocumentKeysUpdate.includes(key)) {
                delete recordToUpdate[key];
            }
        }
    }

    if (collection === 'leads') {
        if (recordToUpdate.name) {
            const [firstName, ...lastNames] = recordToUpdate.name.split(' ');
            recordToUpdate.firstName = firstName || '';
            recordToUpdate.lastName = lastNames.join(' ');
            delete recordToUpdate.name;
        }
        if (recordToUpdate.serviceType) {
            recordToUpdate.serviceName = recordToUpdate.serviceType;
            delete recordToUpdate.serviceType;
        }
        if (recordToUpdate.leadSource) {
            recordToUpdate.source = recordToUpdate.leadSource;
            delete recordToUpdate.leadSource;
        }
        delete recordToUpdate.preferredDate;
        delete recordToUpdate.preferredTime;
        delete recordToUpdate.photos;
        
        if ('estimatedValue' in recordToUpdate) {
            const parsed = Number(recordToUpdate.estimatedValue);
            recordToUpdate.estimatedValue = isNaN(parsed) ? null : parsed;
        }

        if ('priority' in recordToUpdate) {
            const validPriorities = ['Low', 'Normal', 'High', 'Urgent'];
            if (recordToUpdate.priority === 'Medium') {
                recordToUpdate.priority = 'Normal';
            } else if (recordToUpdate.priority && !validPriorities.includes(recordToUpdate.priority)) {
                recordToUpdate.priority = 'Normal'; // Fallback
            }
        }

        if ('status' in recordToUpdate) {
            const validStatuses = ['New', 'Contacted', 'Quoted', 'Won', 'Lost'];
            if (recordToUpdate.status === 'Open' || recordToUpdate.status === 'Pending' || recordToUpdate.status === 'Lead' || recordToUpdate.status === 'New Lead') {
                recordToUpdate.status = 'New';
            } else if (recordToUpdate.status && !validStatuses.includes(recordToUpdate.status)) {
                recordToUpdate.status = 'New'; // Fallback
            }
        }
    }

    if (collection === 'estimates') {
        if ('items' in recordToUpdate) {
            items = recordToUpdate.items;
            itemsTable = 'estimate_items';
        }

        if (recordToUpdate.services && Array.isArray(recordToUpdate.services)) {
            recordToUpdate.serviceName = recordToUpdate.services.join(', ');
        }

        if (recordToUpdate.price !== undefined) recordToUpdate.total = recordToUpdate.price;
        if (recordToUpdate.expirationDate !== undefined) recordToUpdate.expiryDate = recordToUpdate.expirationDate;

        const allowedEstimateKeys = [
            'id', 'createdAt', 'updatedAt', 'userId', 'user_id', 'leadId', 'customerId', 
            'estimateNumber', 'status', 'issueDate', 'expiryDate', 'serviceName', 
            'subtotal', 'discount', 'tax', 'total', 'notes'
        ];

        for (const key of Object.keys(recordToUpdate)) {
             if (!allowedEstimateKeys.includes(key)) {
                 delete recordToUpdate[key];
             }
        }
    } else if (collection === 'jobs') {
        const allowedJobKeys = [
            'id', 'createdAt', 'updatedAt', 'userId', 'user_id', 'customerId', 'estimateId',
            'jobNumber', 'serviceName', 'status', 'scheduledDate', 'arrivalTime',
            'completedAt', 'address', 'city', 'state', 'zipCode', 'notes', 'internalNotes'
        ];

        if (recordToUpdate.services && Array.isArray(recordToUpdate.services)) {
            recordToUpdate.serviceName = recordToUpdate.services.join(', ');
        }

        for (const key of Object.keys(recordToUpdate)) {
             if (!allowedJobKeys.includes(key)) {
                 delete recordToUpdate[key];
             }
        }
    } else if (collection === 'invoices') {
        if ('items' in recordToUpdate) {
            items = recordToUpdate.items;
            delete recordToUpdate.items;
            itemsTable = 'invoice_items';
        }
        
        const allowedInvoiceKeysUpdate = [
            'createdAt', 'updatedAt', 'updated_at', 'userId', 'user_id', 'customerId', 'jobId',
            'invoiceNumber', 'status', 'issueDate', 'dueDate',
            'subtotal', 'discount', 'tax', 'total', 'notes'
        ];
        delete recordToUpdate.id;

        if (recordToUpdate.date && !recordToUpdate.issueDate) recordToUpdate.issueDate = recordToUpdate.date;
        if (recordToUpdate.customerNotes || recordToUpdate.internalNotes) {
            recordToUpdate.notes = [recordToUpdate.customerNotes, recordToUpdate.internalNotes].filter(Boolean).join('\n');
        }

        for (const key of Object.keys(recordToUpdate)) {
             if (!allowedInvoiceKeysUpdate.includes(key)) {
                 delete recordToUpdate[key];
             }
        }
    }

    const finalPayload = toSnake(recordToUpdate);
    console.log(`Supabase Update Payload (${collection}):`, finalPayload);

    const { error } = await supabase.from(collection).update(finalPayload).eq('id', id);
    if (error) {
        console.error(`Supabase error updating ${collection} (${id}):`, error);
        return;
    }

    if (items && itemsTable) {
        await supabase.from(itemsTable).delete().eq(collection === 'estimates' ? 'estimate_id' : 'invoice_id', id);
        const itemsToSave = items.map((i: any) => {
            if (collection === 'estimates') {
                return {
                    estimate_id: id,
                    service_name: i.name || '',
                    description: i.description || '',
                    quantity: i.quantity || 1,
                    unit_price: i.unitPrice || 0,
                    line_total: i.total || 0
                };
            } else {
                const copy = { ...i };
                delete copy.id; // Let Supabase generate a valid UUID/ID
                return {
                    ...copy,
                    invoiceId: id,
                    user_id: session?.user?.id
                };
            }
        });
        if (itemsToSave.length > 0) {
            await supabase.from(itemsTable).insert(collection === 'estimates' ? itemsToSave : toSnake(itemsToSave));
        }
    }

    await fetchAllData();
  };

  const deleteRecord = async <K extends Exclude<keyof SystemData, 'settings'>>(collection: K, id: string) => {
    await supabase.from(collection).delete().eq('id', id);
    await fetchAllData();
  };

  const convertLeadToCustomer = async (leadId: string) => {
    const lead = data.leads.find(l => l.id === leadId);
    if (!lead) return;
    
    const newCustomer = {
      first_name: lead.name ? lead.name.split(' ')[0] : '',
      last_name: lead.name ? lead.name.split(' ').slice(1).join(' ') : '',
      phone: lead.phone,
      email: lead.email,
      address: lead.address,
      notes: `Converted from lead ${lead.name}`,
      user_id: session?.user?.id
    };

    await supabase.from('customers').insert(toSnake(newCustomer));
    await supabase.from('leads').update(toSnake({ status: 'Won', updatedAt: new Date().toISOString() })).eq('id', leadId);
    
    await fetchAllData();
  };

  const approveEstimate = async (estimateId: string) => {
    if (isSupabasePlaceholder) {
      setData(prev => ({
        ...prev,
        estimates: prev.estimates.map(e => e.id === estimateId ? { ...e, status: 'Approved' } : e)
      }));
      return;
    }
    console.log("Estimate Approved");
    const { error: estErr } = await supabase.from('estimates').update(toSnake({ status: 'Approved', updatedAt: new Date().toISOString() })).eq('id', estimateId);
    if (estErr) throw new Error(estErr.message);
    
    setData(prev => ({
  ...prev,
  estimates: prev.estimates.map(e =>
    e.id === estimateId
      ? {
          ...e,
          status: 'Approved',
          updatedAt: new Date().toISOString()
        }
      : e
  )
}));
// Fresh data fetch karo Supabase se
const { data: freshEstimates } = await supabase
  .from('estimates')
  .select('*');
if (freshEstimates) {
  setData(prev => ({
    ...prev,
    estimates: freshEstimates.map(e => toCamel(e))
  }));
}
    const estimate = data.estimates.find(e => e.id === estimateId);
    if (estimate && estimate.leadId) {
        console.log("Lead Loaded");
        const lead = data.leads.find(l => l.id === estimate.leadId);
        if (lead) {
            const userId = estimate.userId || lead.userId;
            
            let customer = data.customers.find(c => 
                c.userId === userId && 
                c.leadId === lead.id
            );
            
            if (customer) {
                console.log("Existing Customer Found", customer.id);
            } else {
                const latestCustomer = data.customers
                    .filter(c => c.customerNumber?.startsWith('CUS-'))
                    .sort((a, b) => {
                        const numA = parseInt(a.customerNumber.split('-')[1] || '0');
                        const numB = parseInt(b.customerNumber.split('-')[1] || '0');
                        return numB - numA;
                    })[0];
                const nextCustNum = latestCustomer ? parseInt(latestCustomer.customerNumber.split('-')[1]) + 1 : 1001;

                const newCustomer = {
                   user_id: userId,
                   lead_id: lead.id,
                   customer_number: `CUS-${nextCustNum}`,
                   status: 'Active',
                   first_name: lead.firstName || lead.name.split(' ')[0] || '',
                   last_name: lead.lastName || lead.name.split(' ').slice(1).join(' ') || '',
                   company_name: lead.companyName || '',
                   email: lead.email || '',
                   phone: lead.phone || '',
                   address: lead.address || '',
                   city: lead.city || '',
                   state: lead.state || '',
                   zip_code: lead.zipCode || '',
                   service_name: lead.serviceName || lead.serviceType || '',
                   notes: `Converted from lead ${lead.name} upon estimate approval\n` + (lead.notes || ''),
                   created_at: new Date().toISOString(),
                   updated_at: new Date().toISOString()
                };

                console.log("Authenticated User", userId);
                console.log("Customer Payload", newCustomer);
                const { data: insertedCust, error: custErr } = await supabase.from('customers').insert(newCustomer).select().single();
                console.log("Customer Insert Response", { data: insertedCust, error: custErr });
                
                if (custErr) {
                    console.log("Supabase Error Code", custErr?.code);
                    console.log("Supabase Error Message", custErr?.message);
                    console.log("Supabase Error Details", custErr?.details);
                    console.log("Supabase Error Hint", custErr?.hint);
                    console.error("Failed to create customer", custErr);
                } else if (insertedCust) {
                    console.log("Customer Created");
                    customer = toCamel(insertedCust);
                }
            }

            if (customer) {
                const leadUpdate = { 
                    converted: true, 
                    converted_customer_id: customer.id, 
                    status: 'Won', 
                    updated_at: new Date().toISOString() 
                };
                await supabase.from('leads').update(leadUpdate).eq('id', lead.id);
                console.log("Lead Updated");
                
                await supabase.from('estimates').update({ 
                    customer_id: customer.id,
                    updated_at: new Date().toISOString()
                }).eq('id', estimateId);
                console.log("Estimate Updated");
                
                console.log("Creating Job...");
                let existingJob = data.jobs.find(j => j.estimateId === estimateId);
                
                if (existingJob) {
                    console.log("Existing Job Found", existingJob.id);
                } else {
                    const latestJob = data.jobs
                        .filter(j => j.jobNumber?.startsWith('JOB-'))
                        .sort((a, b) => {
                            const numA = parseInt(a.jobNumber.split('-')[1] || '0');
                            const numB = parseInt(b.jobNumber.split('-')[1] || '0');
                            return numB - numA;
                        })[0];
                    const nextJobNum = latestJob ? parseInt(latestJob.jobNumber.split('-')[1]) + 1 : 1001;
                    
                    const newJob = {
                        user_id: userId,
                        customer_id: customer.id,
                        estimate_id: estimateId,
                        job_number: `JOB-${nextJobNum}`,
                        service_name: lead.serviceName || lead.serviceType || '',
                        status: 'Pending',
                        scheduled_date: null,
                        arrival_time: null,
                        completed_at: null,
                        address: lead.address || '',
                        city: lead.city || '',
                        state: lead.state || '',
                        zip_code: lead.zipCode || '',
                        notes: estimate.notes || '',
                        internal_notes: '',
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    };
                    
                    console.log("FINAL JOB INSERT PAYLOAD", newJob);
                    const { data: insertedJob, error: jobErr } = await supabase.from('jobs').insert(newJob).select().single();
                    console.log("Supabase Response:", { data: insertedJob, error: jobErr });
                    
                    if (jobErr) {
                        console.error("Failed to create job", jobErr);
                    } else if (insertedJob) {
                        console.log("Job Created");
                        await supabase.from('estimates').update({ job_id: insertedJob.id }).eq('id', estimateId);
                    }
                }
            }
        }
    }
    
    console.log("Workflow Complete");
    await fetchAllData();
  };

  const rejectEstimate = async (estimateId: string) => {
    if (isSupabasePlaceholder) {
      setData(prev => ({
        ...prev,
        estimates: prev.estimates.map(e => e.id === estimateId ? { ...e, status: 'Rejected' } : e)
      }));
      return;
    }
    const { error: rejectErr } = await supabase.from('estimates').update(toSnake({ status: 'Rejected', updatedAt: new Date().toISOString() })).eq('id', estimateId);
    if (rejectErr) throw new Error(rejectErr.message);
    
    const estimate = data.estimates.find(e => e.id === estimateId);
    if (estimate && estimate.leadId) {
        const { error: leadErr } = await supabase.from('leads').update(toSnake({ status: 'Lost', updatedAt: new Date().toISOString() })).eq('id', estimate.leadId);
        if (leadErr) throw new Error(leadErr.message);
    }
    
    await fetchAllData();
  };

  const completeJob = async (jobId: string) => {
    const job = data.jobs.find(j => j.id === jobId);
    if (!job || !job.customerId) return;

    const estimate = job.estimateId ? data.estimates.find(e => e.id === job.estimateId) : null;

    let items: any[] = [];
    if (estimate && estimate.items && estimate.items.length > 0) {
       items = estimate.items.map(ei => ({
          id: ei.id,
          description: ei.name || ei.description,
          quantity: ei.quantity,
          unitPrice: ei.unitPrice,
          amount: ei.total
       }));
    } else if (job.services && job.services.length > 0) {
       items = job.services.map((s, i) => ({
          id: i.toString(),
          description: s,
          quantity: 1,
          unitPrice: estimate?.price ? estimate.price / job.services.length : 0,
          amount: estimate?.price ? estimate.price / job.services.length : 0
       }));
    } else {
       items = [{
          id: '1',
          description: 'Junk Removal Service',
          quantity: 1,
          unitPrice: estimate?.price || 0,
          amount: estimate?.price || 0
       }];
    }

    const discount = estimate?.discount || 0;
    const tax = estimate?.tax || 0;
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    const total = subtotal - discount + tax;

    const nextNum = Math.max(data.settings.startingInvoiceNumber, data.invoices.length ? parseInt(data.invoices[0].invoiceNumber.replace(data.settings.invoicePrefix, '')) + 1 : data.settings.startingInvoiceNumber) || data.settings.startingInvoiceNumber;

    const newInvoice = {
      invoiceNumber: `${data.settings.invoicePrefix}${nextNum}`,
      customerId: job.customerId,
      jobId: job.id,
      issueDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      subtotal,
      discount,
      tax,
      total,
      status: 'Draft' as const,
      notes: [estimate?.notes, job.notes, job.internalNotes].filter(Boolean).join('\n'),
      user_id: session?.user?.id
    };

    const { data: insertedInv, error: invErr } = await supabase.from('invoices').insert(toSnake(newInvoice)).select().single();
    if (!invErr && insertedInv) {
        const itemsToSave = items.map(i => {
            const copy = { ...i };
            delete copy.id; // Let Supabase generate a valid UUID/ID
            return {
                ...copy,
                invoiceId: insertedInv.id,
                user_id: session?.user?.id
            };
        });
        await supabase.from('invoice_items').insert(toSnake(itemsToSave));
    }
    
    await supabase.from('jobs').update(toSnake({ status: 'Completed', updatedAt: new Date().toISOString() })).eq('id', jobId);

    await fetchAllData();
  };

  if (!isLoaded) {
      return <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 text-white">Loading CRM Data...</div>;
  }

  return (
    <DataContext.Provider value={{ 
      data, updateData, addRecord, updateRecord, deleteRecord, 
      convertLeadToCustomer, approveEstimate, rejectEstimate, completeJob 
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useAppStore = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useAppStore must be used within DataProvider');
  return context;
};

