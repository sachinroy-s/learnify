import axios from 'axios';
import { apiClient } from './apiClient';

export const mediaService = {
  async uploadFile(file, assetType = 'thumbnail') {
    const { data } = await apiClient.post('/media/upload-signature', { assetType });
    const { signature, timestamp, cloudName, apiKey, folder, resourceType, type } = data.data;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', apiKey);
    formData.append('timestamp', timestamp);
    formData.append('signature', signature);
    formData.append('folder', folder);
    formData.append('type', type);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
    const res = await axios.post(uploadUrl, formData);

    return {
      url: res.data.secure_url,
      publicId: res.data.public_id,
      duration: res.data.duration || 0,
      bytes: res.data.bytes || 0,
    };
  },
};
