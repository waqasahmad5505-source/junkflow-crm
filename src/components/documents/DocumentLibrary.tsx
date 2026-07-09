import React, { useState, useMemo } from "react";
import { useAppStore } from "../../store/DataContext";
import { FileDocument, DocumentCategory } from "../../types";
import { Card, CardContent, Button, Input, Badge, Dialog, Label } from "../ui";
import { supabase, BUCKET_NAME } from "../../lib/supabase";
import { format, parseISO } from "date-fns";
import {
  FileText,
  Image as ImageIcon,
  FileSearch,
  Trash2,
  Download,
  Eye,
  Edit2,
  UploadCloud,
  Search,
  Filter,
  X,
  Loader2,
  LayoutGrid,
  List,
} from "lucide-react";
import toast from "react-hot-toast";

interface Props {
  title?: string;
  customerId?: string;
  jobId?: string;
  invoiceId?: string;
  estimateId?: string;
  hideFilters?: boolean;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
const CATEGORIES: DocumentCategory[] = [
  "Estimate PDFs",
  "Invoice PDFs",
  "Before Photos",
  "After Photos",
  "Customer Photos",
  "Driver License",
  "Insurance Documents",
  "Contracts",
  "Signed Agreements",
  "Receipts",
  "Permits",
  "Other Files",
];

export function DocumentLibrary({
  title = "Document Library",
  customerId,
  jobId,
  invoiceId,
  estimateId,
  hideFilters,
}: Props) {
  const { data, addRecord, updateRecord, deleteRecord } = useAppStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const [isUploading, setIsUploading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadCategory, setUploadCategory] =
    useState<DocumentCategory>("Other Files");
  const [uploadCustomer, setUploadCustomer] = useState<string>(
    customerId || "",
  );

  const [previewDoc, setPreviewDoc] = useState<FileDocument | null>(null);
  const [renameDoc, setRenameDoc] = useState<FileDocument | null>(null);
  const [newName, setNewName] = useState("");

  const documents = useMemo(() => {
    let docs = data.documents || [];
    if (customerId) docs = docs.filter((d) => d.customerId === customerId);
    if (jobId) docs = docs.filter((d) => d.jobId === jobId);
    if (invoiceId) docs = docs.filter((d) => d.invoiceId === invoiceId);
    if (estimateId) docs = docs.filter((d) => d.estimateId === estimateId);

    if (filterCategory !== "All")
      docs = docs.filter((d) => d.categoryId === filterCategory);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      docs = docs.filter(
        (d) =>
          d.fileName?.toLowerCase().includes(q) ||
          data.customers
            .find((c) => c.id === d.customerId)
            ?.name.toLowerCase()
            .includes(q) ||
          (d.jobId &&
            data.jobs
              .find((j) => j.id === d.jobId)
              ?.jobNumber.toLowerCase()
              .includes(q)) ||
          (d.invoiceId &&
            data.invoices
              .find((i) => i.id === d.invoiceId)
              ?.invoiceNumber.toLowerCase()
              .includes(q)),
      );
    }

    return docs.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [
    data.documents,
    customerId,
    jobId,
    invoiceId,
    estimateId,
    filterCategory,
    searchQuery,
  ]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArr = Array.from(e.target.files) as File[];
      const validFiles = filesArr.filter((f) => {
        if (f.size > MAX_FILE_SIZE) {
          toast.error(`${f.name} is larger than 10MB`);
          return false;
        }
        if (!ALLOWED_MIME_TYPES.includes(f.type) && !f.name.endsWith(".pdf")) {
          toast.error(`${f.name} is not a supported file type`);
          return false;
        }
        return true;
      });
      setUploadFiles((prev) => [...prev, ...validFiles]);
    }
  };

  const uploadToSupabase = async () => {
    if (uploadFiles.length === 0) return;
    if (!uploadCustomer && !customerId) {
      toast.error("Please select a customer for these documents.");
      return;
    }

    setIsUploading(true);
    toast.loading("Uploading documents...", { id: "upload-toast" });

    try {
      const targetCustomerId = customerId || uploadCustomer;
      for (const file of uploadFiles) {
        const fileExt = file.name.split(".").pop();
        const storedName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${targetCustomerId}/${storedName}`;

        const { data: uploadData, error } = await supabase.storage
          .from(BUCKET_NAME)
          .upload(filePath, file);

        if (error) {
          throw error;
        }

        const { data: publicUrlData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(filePath);

        const newDoc: FileDocument = {
          id: `DOC${Date.now()}${Math.floor(Math.random() * 1000)}`,
          fileName: file.name,
          originalFileName: file.name,
          storageUrl: publicUrlData.publicUrl,
          storagePath: filePath,
          fileSize: file.size,
          fileType: file.type,
          categoryId: uploadCategory,
          customerId: targetCustomerId,
          jobId: jobId,
          invoiceId: invoiceId,
          estimateId: estimateId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await addRecord("documents", newDoc);
      }

      toast.success("Documents uploaded successfully", { id: "upload-toast" });
      setIsUploadModalOpen(false);
      setUploadFiles([]);
    } catch (err: any) {
      toast.error(err.message || "Error uploading documents", {
        id: "upload-toast",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (doc: FileDocument) => {
    if (confirm("This document will be permanently deleted. Are you sure?")) {
      if (doc.storagePath) {
        await supabase.storage.from(BUCKET_NAME).remove([doc.storagePath]);
      } else if (!doc.storageUrl.startsWith("blob:")) {
        try {
          const urlObj = new URL(doc.storageUrl);
          const pathParts = urlObj.pathname.split(`/${BUCKET_NAME}/`);
          if (pathParts.length > 1) {
            const filePath = pathParts[1];
            await supabase.storage.from(BUCKET_NAME).remove([filePath]);
          }
        } catch (e) {
          console.error("Error splitting URL for delete", e);
        }
      }
      await deleteRecord("documents", doc.id);
      toast.success("Document deleted");
    }
  };

  const getDocUrl = (doc: FileDocument) => {
    if (doc.storagePath) {
      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(doc.storagePath);
      return data.publicUrl;
    }
    return doc.storageUrl;
  };

  const handleDownload = async (doc: FileDocument) => {
    try {
      const docUrl = getDocUrl(doc);
      const response = await fetch(docUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = doc.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Download started");
    } catch (err) {
      toast.error("Failed to download file");
      window.open(getDocUrl(doc), "_blank");
    }
  };

  const handleRename = async () => {
    if (renameDoc && newName.trim()) {
      let finalName = newName.trim();
      // keeping extension
      const extMatch = renameDoc.originalFileName.match(/\.([^.]+)$/);
      if (extMatch && !finalName.endsWith(extMatch[0])) {
        finalName += extMatch[0];
      }
      await updateRecord("documents", renameDoc.id, { fileName: finalName });
      setRenameDoc(null);
      setNewName("");
      toast.success("Document renamed");
    }
  };

  const openPreview = (doc: FileDocument) => {
    setPreviewDoc(doc);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes("image"))
      return <ImageIcon className="w-5 h-5 text-indigo-400" />;
    if (fileType.includes("pdf"))
      return <FileText className="w-5 h-5 text-red-400" />;
    return <FileText className="w-5 h-5 text-neutral-400" />;
  };

  return (
    <div className="space-y-4">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        {!hideFilters && (
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
            <div className="relative w-full sm:max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <Input
                type="text"
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-neutral-900 border-neutral-700 w-full"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-neutral-500 shrink-0" />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="bg-neutral-900 border border-neutral-700 text-white rounded-md text-sm p-2 w-full sm:w-auto custom-scrollbar flex-1 sm:flex-none"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center bg-neutral-900 border border-neutral-700 rounded-md shrink-0 self-start sm:self-auto">
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-l-md transition-colors ${viewMode === "list" ? "bg-neutral-800 text-white" : "text-neutral-500 hover:text-white"}`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-r-md transition-colors ${viewMode === "grid" ? "bg-neutral-800 text-white" : "text-neutral-500 hover:text-white"}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        <Button
          onClick={() => setIsUploadModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 w-full sm:w-auto flex items-center justify-center mt-2 md:mt-0"
        >
          <UploadCloud className="w-4 h-4 mr-2" /> Upload
        </Button>
      </div>

      {/* Document List */}
      {viewMode === "list" ? (
        <Card className="bg-neutral-900 border-neutral-800">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-neutral-400 uppercase bg-neutral-950 border-b border-neutral-800">
                <tr>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">File Name</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Category</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Customer</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Size</th>
                  <th className="px-4 py-3 font-medium text-right cursor-pointer sticky right-0 bg-neutral-950 whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {documents.length > 0 ? (
                  documents.map((doc) => {
                    const customer = data.customers.find(
                      (c) => c.id === doc.customerId,
                    );
                    return (
                      <tr
                        key={doc.id}
                        className="border-b border-neutral-800 hover:bg-neutral-800/50 transition-colors group"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {getFileIcon(doc.fileType)}
                            <div>
                              <p
                                className="text-white font-medium break-all cursor-pointer hover:underline"
                                onClick={() => openPreview(doc)}
                              >
                                {doc.fileName}
                              </p>
                              {doc.notes && (
                                <p className="text-xs text-neutral-500 mt-0.5">
                                  {doc.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant="outline"
                            className="text-xs whitespace-nowrap bg-neutral-950"
                          >
                            {doc.categoryId}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-neutral-300">
                            {customer?.name || "Unknown"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-neutral-400 whitespace-nowrap">
                          {format(parseISO(doc.createdAt), "MMM d, yyyy")}
                        </td>
                        <td className="px-4 py-3 text-neutral-400 whitespace-nowrap">
                          {formatSize(doc.fileSize)}
                        </td>
                        <td className="px-4 py-3 text-right sticky right-0 bg-neutral-900 group-hover:bg-neutral-800/50 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => openPreview(doc)}
                              className="p-1.5 text-neutral-400 hover:text-indigo-400 hover:bg-neutral-800 rounded transition-colors"
                              title="Preview"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDownload(doc)}
                              className="p-1.5 text-neutral-400 hover:text-emerald-400 hover:bg-neutral-800 rounded transition-colors"
                              title="Download"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setRenameDoc(doc);
                                setNewName(
                                  doc.fileName.replace(/\.[^/.]+$/, ""),
                                );
                              }}
                              className="p-1.5 text-neutral-400 hover:text-yellow-400 hover:bg-neutral-800 rounded transition-colors"
                              title="Rename"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(doc)}
                              className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-16 text-center text-neutral-500"
                    >
                      <FileSearch className="w-12 h-12 mx-auto text-neutral-700 mb-4" />
                      <p className="text-lg font-medium text-neutral-400">
                        No documents uploaded yet.
                      </p>
                      <p className="text-sm mt-1 mb-4">
                        Upload your first document to get started.
                      </p>
                      <Button
                        onClick={() => setIsUploadModalOpen(true)}
                        variant="outline"
                      >
                        <UploadCloud className="w-4 h-4 mr-2" /> Upload Document
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {documents.length > 0 ? (
            documents.map((doc) => {
              const customer = data.customers.find(
                (c) => c.id === doc.customerId,
              );
              return (
                <Card
                  key={doc.id}
                  className="bg-neutral-900 border-neutral-800 overflow-hidden flex flex-col group hover:border-neutral-700 transition-colors"
                >
                  <div
                    className="aspect-square bg-neutral-950 relative flex items-center justify-center cursor-pointer overflow-hidden border-b border-neutral-800"
                    onClick={() => openPreview(doc)}
                  >
                    {doc.fileType.includes("image") ? (
                      <img
                        src={getDocUrl(doc)}
                        alt={doc.fileName}
                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                        loading="lazy"
                      />
                    ) : (
                      getFileIcon(doc.fileType)
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openPreview(doc);
                        }}
                        className="p-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-full transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownload(doc);
                        }}
                        className="p-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-full transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3 flex-1 flex flex-col">
                    <p
                      className="text-sm font-medium text-white truncate mb-1 cursor-pointer hover:underline"
                      onClick={() => openPreview(doc)}
                      title={doc.fileName}
                    >
                      {doc.fileName}
                    </p>
                    <div className="flex justify-between items-center text-xs text-neutral-500 mb-2">
                      <span className="truncate max-w-[100px]">
                        {customer?.name || "Unknown"}
                      </span>
                      <span>{formatSize(doc.fileSize)}</span>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-neutral-950 px-1 py-0 w-fit"
                    >
                      {doc.categoryId}
                    </Badge>

                    <div className="mt-auto pt-3 flex justify-end gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          setRenameDoc(doc);
                          setNewName(doc.fileName.replace(/\.[^/.]+$/, ""));
                        }}
                        className="p-1.5 text-neutral-400 hover:text-yellow-400 hover:bg-neutral-800 rounded transition-colors"
                        title="Rename"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(doc)}
                        className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })
          ) : (
            <div className="col-span-full py-16 text-center text-neutral-500 bg-neutral-900 border border-neutral-800 rounded-lg">
              <FileSearch className="w-12 h-12 mx-auto text-neutral-700 mb-4" />
              <p className="text-lg font-medium text-neutral-400">
                No documents uploaded yet.
              </p>
              <p className="text-sm mt-1 mb-4">
                Upload your first document to get started.
              </p>
              <Button
                onClick={() => setIsUploadModalOpen(true)}
                variant="outline"
              >
                <UploadCloud className="w-4 h-4 mr-2" /> Upload Document
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Upload Modal */}
      <Dialog
        isOpen={isUploadModalOpen}
        onClose={() => {
          if (!isUploading) {
            setIsUploadModalOpen(false);
            setUploadFiles([]);
          }
        }}
        title="Upload Documents"
      >
        <div className="space-y-4">
          <div>
            <Label>Document Category</Label>
            <select
              value={uploadCategory}
              onChange={(e) =>
                setUploadCategory(e.target.value as DocumentCategory)
              }
              className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {!customerId && (
            <div>
              <Label>Select Customer</Label>
              <select
                value={uploadCustomer}
                onChange={(e) => setUploadCustomer(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-700 text-white rounded-md p-2 text-sm mt-1"
              >
                <option value="">-- Select Customer --</option>
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="border-2 border-dashed border-neutral-700 rounded-lg p-6 text-center hover:border-indigo-500 transition-colors bg-neutral-950/50">
            <input
              type="file"
              multiple
              onChange={handleFileChange}
              className="hidden"
              id="file-upload"
              disabled={isUploading}
              accept={ALLOWED_MIME_TYPES.join(",")}
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center"
            >
              <UploadCloud className="w-8 h-8 text-indigo-400 mb-2" />
              <span className="text-sm font-medium text-white mb-1">
                Click to browse or drag & drop files here
              </span>
              <span className="text-xs text-neutral-500">
                PDF, JPG, PNG, WEBP (Max 10MB)
              </span>
            </label>
          </div>

          {uploadFiles.length > 0 && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-3 max-h-40 overflow-y-auto custom-scrollbar">
              <p className="text-xs font-medium text-neutral-400 mb-2 uppercase">
                Files to upload
              </p>
              <ul className="space-y-2 text-sm">
                {uploadFiles.map((f, i) => (
                  <li
                    key={i}
                    className="flex justify-between items-center text-white"
                  >
                    <span className="truncate max-w-[200px] sm:max-w-[300px]">
                      {f.name}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-neutral-500">
                        {formatSize(f.size)}
                      </span>
                      <button
                        onClick={() =>
                          setUploadFiles((files) =>
                            files.filter((_, idx) => idx !== i),
                          )
                        }
                        disabled={isUploading}
                        className="text-neutral-500 hover:text-red-400"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-neutral-800">
            <Button
              variant="outline"
              onClick={() => setIsUploadModalOpen(false)}
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={uploadToSupabase}
              disabled={
                isUploading ||
                uploadFiles.length === 0 ||
                (!customerId && !uploadCustomer)
              }
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading...
                </>
              ) : (
                "Start Upload"
              )}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Rename Modal */}
      <Dialog
        isOpen={!!renameDoc}
        onClose={() => setRenameDoc(null)}
        title="Rename Document"
      >
        <div className="space-y-4">
          <div>
            <Label>File Name</Label>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Enter new name"
            />
            <p className="text-xs text-neutral-500 mt-1">
              Extension will be preserved automatically.
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-neutral-800">
            <Button variant="outline" onClick={() => setRenameDoc(null)}>
              Cancel
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={handleRename}
            >
              Save Name
            </Button>
          </div>
        </div>
      </Dialog>

      {/* File Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-neutral-800 shrink-0">
              <h3 className="text-lg font-bold text-white truncate max-w-lg">
                {previewDoc.fileName}
              </h3>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => handleDownload(previewDoc)}
                  variant="outline"
                  size="sm"
                >
                  <Download className="w-4 h-4 mr-2" /> Download
                </Button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-full text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 flex-1 h-0 flex items-center justify-center bg-neutral-950 overflow-hidden">
              {previewDoc.fileType.includes("image") ? (
                <img
                  src={getDocUrl(previewDoc)}
                  alt={previewDoc.fileName}
                  className="max-w-full max-h-full object-contain"
                  loading="lazy"
                />
              ) : previewDoc.fileType.includes("pdf") ? (
                <iframe
                  src={`${getDocUrl(previewDoc)}#view=FitH`}
                  title={previewDoc.fileName}
                  className="w-full h-full border-0 rounded-md"
                />
              ) : (
                <div className="text-center">
                  <FileText className="w-24 h-24 text-neutral-700 mx-auto mb-4" />
                  <p className="text-white text-lg mb-2">
                    No Preview Available
                  </p>
                  <p className="text-neutral-500 text-sm mb-6">
                    This file type cannot be previewed within the application.
                  </p>
                  <Button
                    onClick={() => handleDownload(previewDoc)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    Download File
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
