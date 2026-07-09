import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Badge,
} from "../../components/ui";
import { useAppStore } from "../../store/DataContext";
import toast from "react-hot-toast";
import {
  Building2,
  Palette,
  FileText,
  Calculator,
  DollarSign,
  Clock,
  CalendarDays,
  Settings as SettingsIcon,
  CreditCard,
  Bell,
  User,
  Shield,
  Database,
  Info,
  LayoutTemplate,
  Link as LinkIcon,
  Trash2,
  Plus,
} from "lucide-react";
import { Service, Settings as SettingsType } from "../../types";

export default function Settings() {
  const { data, updateData } = useAppStore();
  const [activeTab, setActiveTab] = useState("business");

  // Local state for all settings to allow saving only on submit
  const [settings, setSettings] = useState<SettingsType>(data.settings);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateData({ settings });
      toast.success("Settings Saved Successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (field: keyof SettingsType, value: any) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedInputChange = (
    parent: keyof SettingsType,
    field: string,
    value: any,
  ) => {
    setSettings((prev) => ({
      ...prev,
      [parent]: {
        ...(prev[parent] as any),
        [field]: value,
      },
    }));
  };

  const tabs = [
    { id: "business", label: "Business Profile", icon: Building2 },
    { id: "branding", label: "Branding", icon: Palette },
    { id: "invoice", label: "Invoice Settings", icon: FileText },
    { id: "tax", label: "Tax Settings", icon: Calculator },
    { id: "currency", label: "Currency Settings", icon: DollarSign },
    { id: "datetime", label: "Date & Time", icon: Clock },
    { id: "hours", label: "Business Hours", icon: CalendarDays },
    { id: "services", label: "Services", icon: SettingsIcon },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Settings
          </h1>
          <p className="text-neutral-400 mt-1">
            Manage all your system preferences and configurations
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          {isSaving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Navigation Sidebar */}
        <div className="md:col-span-1 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-indigo-600 text-white"
                    : "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Settings Content */}
        <div className="md:col-span-3 space-y-6">
          {activeTab === "business" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle>Business Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-20 h-20 bg-neutral-800 rounded-lg flex items-center justify-center overflow-hidden border border-neutral-700">
                    {settings.companyLogo ? (
                      <img
                        src={settings.companyLogo}
                        alt="Logo"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Building2 className="w-8 h-8 text-neutral-500" />
                    )}
                  </div>
                  <div>
                    <Label>Company Logo URL</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        value={settings.companyLogo}
                        onChange={(e) =>
                          handleInputChange("companyLogo", e.target.value)
                        }
                        placeholder="https://example.com/logo.png"
                        className="w-full"
                      />
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">
                      Direct upload via Supabase storage coming soon.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Company Name</Label>
                    <Input
                      value={settings.companyName}
                      onChange={(e) =>
                        handleInputChange("companyName", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Owner Name</Label>
                    <Input
                      value={settings.ownerName}
                      onChange={(e) =>
                        handleInputChange("ownerName", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Business Email</Label>
                    <Input
                      type="email"
                      value={settings.businessEmail}
                      onChange={(e) =>
                        handleInputChange("businessEmail", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Business Phone</Label>
                    <Input
                      value={settings.businessPhone}
                      onChange={(e) =>
                        handleInputChange("businessPhone", e.target.value)
                      }
                    />
                  </div>
                  <div className="col-span-2">
                    <Label>Website</Label>
                    <Input
                      value={settings.website}
                      onChange={(e) =>
                        handleInputChange("website", e.target.value)
                      }
                    />
                  </div>
                  <div className="col-span-2">
                    <Label>Street Address</Label>
                    <Input
                      value={settings.streetAddress}
                      onChange={(e) =>
                        handleInputChange("streetAddress", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>City</Label>
                    <Input
                      value={settings.city}
                      onChange={(e) =>
                        handleInputChange("city", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>State / Province</Label>
                    <Input
                      value={settings.state}
                      onChange={(e) =>
                        handleInputChange("state", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>ZIP / Postal Code</Label>
                    <Input
                      value={settings.zipCode}
                      onChange={(e) =>
                        handleInputChange("zipCode", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Country</Label>
                    <Input
                      value={settings.country}
                      onChange={(e) =>
                        handleInputChange("country", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Business License Number (Optional)</Label>
                    <Input
                      value={settings.businessLicense}
                      onChange={(e) =>
                        handleInputChange("businessLicense", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Tax ID (Optional)</Label>
                    <Input
                      value={settings.taxId}
                      onChange={(e) =>
                        handleInputChange("taxId", e.target.value)
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "branding" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle>Branding</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Primary Accent Color</Label>
                  <div className="flex items-center gap-3 mt-1">
                    <input
                      type="color"
                      value={settings.primaryColor}
                      onChange={(e) =>
                        handleInputChange("primaryColor", e.target.value)
                      }
                      className="h-10 w-20 bg-neutral-900 border-neutral-700 rounded cursor-pointer"
                    />
                    <Input
                      value={settings.primaryColor}
                      onChange={(e) =>
                        handleInputChange("primaryColor", e.target.value)
                      }
                      className="w-32"
                    />
                  </div>
                </div>
                <div>
                  <Label>Company Slogan</Label>
                  <Input
                    value={settings.companySlogan}
                    onChange={(e) =>
                      handleInputChange("companySlogan", e.target.value)
                    }
                  />
                </div>
                <div>
                  <Label>Invoice Footer Text</Label>
                  <Input
                    value={settings.invoiceFooterText}
                    onChange={(e) =>
                      handleInputChange("invoiceFooterText", e.target.value)
                    }
                  />
                </div>
                <div>
                  <Label>Estimate Footer Text</Label>
                  <Input
                    value={settings.estimateFooterText}
                    onChange={(e) =>
                      handleInputChange("estimateFooterText", e.target.value)
                    }
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "invoice" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle>Invoice Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Invoice Prefix</Label>
                    <Input
                      value={settings.invoicePrefix}
                      onChange={(e) =>
                        handleInputChange("invoicePrefix", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Starting Invoice Number</Label>
                    <Input
                      type="number"
                      value={settings.startingInvoiceNumber}
                      onChange={(e) =>
                        handleInputChange(
                          "startingInvoiceNumber",
                          parseInt(e.target.value) || 0,
                        )
                      }
                    />
                  </div>
                  <div>
                    <Label>Estimate Prefix</Label>
                    <Input
                      value={settings.estimatePrefix}
                      onChange={(e) =>
                        handleInputChange("estimatePrefix", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Job Prefix</Label>
                    <Input
                      value={settings.jobPrefix}
                      onChange={(e) =>
                        handleInputChange("jobPrefix", e.target.value)
                      }
                    />
                  </div>
                </div>
                <p className="text-sm text-neutral-400 mt-4">
                  Next Invoice Number: {settings.invoicePrefix}
                  {settings.startingInvoiceNumber}
                </p>
              </CardContent>
            </Card>
          )}

          {activeTab === "tax" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle>Tax Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2 mb-4">
                  <input
                    type="checkbox"
                    id="enableTax"
                    checked={settings.enableTax}
                    onChange={(e) =>
                      handleInputChange("enableTax", e.target.checked)
                    }
                    className="w-4 h-4 text-indigo-600 bg-neutral-900 border-neutral-700 rounded focus:ring-indigo-600 focus:ring-offset-neutral-900"
                  />
                  <Label htmlFor="enableTax" className="mb-0 cursor-pointer">
                    Enable Tax on Estimates and Invoices
                  </Label>
                </div>

                {settings.enableTax && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Tax Name (e.g. Sales Tax, GST, VAT)</Label>
                      <Input
                        value={settings.taxName}
                        onChange={(e) =>
                          handleInputChange("taxName", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <Label>Default Tax %</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={settings.defaultTaxRate}
                        onChange={(e) =>
                          handleInputChange(
                            "defaultTaxRate",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === "currency" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle>Currency Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Currency Code</Label>
                    <select
                      value={settings.currency}
                      onChange={(e) =>
                        handleInputChange("currency", e.target.value)
                      }
                      className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
                    >
                      <option value="USD">USD - US Dollar</option>
                      <option value="CAD">CAD - Canadian Dollar</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                      <option value="AUD">AUD - Australian Dollar</option>
                    </select>
                  </div>
                  <div>
                    <Label>Currency Symbol</Label>
                    <Input
                      value={settings.currencySymbol}
                      onChange={(e) =>
                        handleInputChange("currencySymbol", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Decimal Format</Label>
                    <select
                      value={settings.decimalFormat}
                      onChange={(e) =>
                        handleInputChange("decimalFormat", e.target.value)
                      }
                      className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
                    >
                      <option value=".">Period (.)</option>
                      <option value=",">Comma (,)</option>
                    </select>
                  </div>
                  <div>
                    <Label>Thousands Separator</Label>
                    <select
                      value={settings.thousandsSeparator}
                      onChange={(e) =>
                        handleInputChange("thousandsSeparator", e.target.value)
                      }
                      className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
                    >
                      <option value=",">Comma (,)</option>
                      <option value=".">Period (.)</option>
                      <option value=" ">Space ( )</option>
                      <option value="">None</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "datetime" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle>Date & Time</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Timezone</Label>
                    <select
                      value={settings.timezone}
                      onChange={(e) =>
                        handleInputChange("timezone", e.target.value)
                      }
                      className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">
                        Eastern Time (US & Canada)
                      </option>
                      <option value="America/Chicago">
                        Central Time (US & Canada)
                      </option>
                      <option value="America/Denver">
                        Mountain Time (US & Canada)
                      </option>
                      <option value="America/Los_Angeles">
                        Pacific Time (US & Canada)
                      </option>
                    </select>
                  </div>
                  <div>
                    <Label>Date Format</Label>
                    <select
                      value={settings.dateFormat}
                      onChange={(e) =>
                        handleInputChange("dateFormat", e.target.value)
                      }
                      className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
                    >
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>
                  <div>
                    <Label>Time Format</Label>
                    <select
                      value={settings.timeFormat}
                      onChange={(e) =>
                        handleInputChange(
                          "timeFormat",
                          e.target.value as "12h" | "24h",
                        )
                      }
                      className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
                    >
                      <option value="12h">12 Hour (AM/PM)</option>
                      <option value="24h">24 Hour</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "hours" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle>Business Hours</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.keys(settings.businessHours).map((dayRaw) => {
                  const day = dayRaw as keyof typeof settings.businessHours;
                  const hours = settings.businessHours[day];
                  const dayStr = String(day);
                  return (
                    <div
                      key={dayStr}
                      className="flex items-center gap-4 py-2 border-b border-neutral-800 last:border-0"
                    >
                      <div className="w-32">
                        <span className="capitalize text-white font-medium">
                          {dayStr}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 w-24">
                        <input
                          type="checkbox"
                          id={`closed-${dayStr}`}
                          checked={hours.closed}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              businessHours: {
                                ...prev.businessHours,
                                [day]: {
                                  ...prev.businessHours[day],
                                  closed: e.target.checked,
                                },
                              },
                            }))
                          }
                          className="w-4 h-4 text-indigo-600 bg-neutral-900 border-neutral-700 rounded focus:ring-indigo-600 focus:ring-offset-neutral-900"
                        />
                        <Label
                          htmlFor={`closed-${dayStr}`}
                          className="mb-0 text-neutral-400 cursor-pointer"
                        >
                          Closed
                        </Label>
                      </div>
                      <div className="flex items-center gap-2 flex-1">
                        <Input
                          type="time"
                          value={hours.open}
                          disabled={hours.closed}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              businessHours: {
                                ...prev.businessHours,
                                [day]: {
                                  ...prev.businessHours[day],
                                  open: e.target.value,
                                },
                              },
                            }))
                          }
                        />
                        <span className="text-neutral-500">to</span>
                        <Input
                          type="time"
                          value={hours.close}
                          disabled={hours.closed}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              businessHours: {
                                ...prev.businessHours,
                                [day]: {
                                  ...prev.businessHours[day],
                                  close: e.target.value,
                                },
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {activeTab === "services" && (
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Services</CardTitle>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSettings((prev) => ({
                        ...prev,
                        services: [
                          ...prev.services,
                          {
                            id: `SRV${Date.now()}`,
                            name: "New Service",
                            defaultPrice: 0,
                            description: "",
                            status: "Active",
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                          },
                        ],
                      }));
                    }}
                    className="bg-neutral-800 hover:bg-neutral-700 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" /> Add Service
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {settings.services.length === 0 ? (
                  <p className="text-neutral-500 text-center py-4">
                    No services defined.
                  </p>
                ) : (
                  settings.services.map((service, index) => (
                    <div
                      key={service.id}
                      className="bg-neutral-950 p-4 rounded-lg space-y-3 relative border border-neutral-800"
                    >
                      <button
                        onClick={() => {
                          setSettings((prev) => ({
                            ...prev,
                            services: prev.services.filter(
                              (s) => s.id !== service.id,
                            ),
                          }));
                        }}
                        className="absolute top-4 right-4 text-neutral-500 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-8">
                        <div>
                          <Label>Service Name</Label>
                          <Input
                            value={service.name}
                            onChange={(e) => {
                              const newServices = [...settings.services];
                              newServices[index].name = e.target.value;
                              handleInputChange("services", newServices);
                            }}
                          />
                        </div>
                        <div>
                          <Label>Default Price</Label>
                          <Input
                            type="number"
                            value={service.defaultPrice}
                            onChange={(e) => {
                              const newServices = [...settings.services];
                              newServices[index].defaultPrice =
                                parseFloat(e.target.value) || 0;
                              handleInputChange("services", newServices);
                            }}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Label>Description</Label>
                          <Input
                            value={service.description}
                            onChange={(e) => {
                              const newServices = [...settings.services];
                              newServices[index].description = e.target.value;
                              handleInputChange("services", newServices);
                            }}
                          />
                        </div>
                        <div>
                          <Label>Status</Label>
                          <select
                            value={service.status}
                            onChange={(e) => {
                              const newServices = [...settings.services];
                              newServices[index].status = e.target.value as
                                | "Active"
                                | "Inactive";
                              handleInputChange("services", newServices);
                            }}
                            className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
                          >
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

        </div>
      </div>
    </div>
  );
}
