
import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
  timeout: 60000,
});

// Dashboard
export const getDashboardStats = async () => {
  const response = await API.get("/api/dashboard/stats");
  return response.data;
};

// Buyers
export const getBuyers = async (filters = {}) => {
  const params = {};

  if (typeof filters === "string") {
    if (filters.trim()) params.search = filters.trim();
  } else {
    Object.entries(filters).forEach(([key, value]) => {
      if (value && String(value).trim()) {
        params[key] = value;
      }
    });
  }

  const response = await API.get("/api/buyers/", { params });
  return response.data;
};

export const createBuyer = async (buyerData) => {
  const response = await API.post("/api/buyers/", buyerData);
  return response.data;
};

export const deleteBuyer = async (buyerId) => {
  const response = await API.delete(`/api/buyers/${buyerId}`);
  return response.data;
};

export const importBuyersCsv = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post(
    "/api/buyers/import-csv",
    formData
  );

  return response.data;
};

export const validateAllBuyerEmails = async () => {
  const response = await API.post("/api/buyers/validate-all");
  return response.data;
};

// AI Classification
export const classifyBuyer = async (buyerId) => {
  const response = await API.post(
    `/api/classification/buyers/${buyerId}`
  );

  return response.data;
};

export const classifyAllBuyers = async ({
  force = false,
  limit = 100,
} = {}) => {
  const response = await API.post(
    "/api/classification/classify-all",
    null,
    {
      params: { force, limit },
      timeout: 180000,
    }
  );

  return response.data;
};

// Email Campaigns
export const createCampaignDrafts = async (campaignData) => {
  const response = await API.post("/api/campaigns/", campaignData);
  return response.data;
};

export const getCampaigns = async () => {
  const response = await API.get("/api/campaigns/");
  return response.data;
};

export const getCampaign = async (campaignId) => {
  const response = await API.get(`/api/campaigns/${campaignId}`);
  return response.data;
};

export const deleteCampaign = async (campaignId) => {
  const response = await API.delete(`/api/campaigns/${campaignId}`);
  return response.data;
};

// Reports and Analytics
export const getReports = async () => {
  const response = await API.get("/api/reports/");
  return response.data;
};

// Backend health
export const checkBackendHealth = async () => {
  const response = await API.get("/api/health");
  return response.data;
};

export default API;
