import axios from 'axios';
import { apiClient } from './apiClient';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const mediaService = {
  async uploadFile(file, assetType = 'thumbnail') {
    try {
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
    } catch (err) {
      if (err.response?.data?.code === 'MEDIA_NOT_CONFIGURED' && assetType === 'thumbnail') {
        const dataUrl = await readFileAsDataUrl(file);
        const { data } = await apiClient.post('/media/local-upload', {
          filename: file.name,
          dataUrl,
        });
        return data.data;
      }
      throw err;
    }
  },
};
