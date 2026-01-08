import { useState, useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook générique pour les appels API avec gestion d'état
 */
export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (method, url, data = null) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.call(method, url, data);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { execute, loading, error };
};

/**
 * Hook pour les opérations CRUD sur une entité
 */
export const useCrud = (baseUrl) => {
  const { execute, loading, error } = useApi();

  const getAll = useCallback(() => execute('GET', baseUrl), [execute, baseUrl]);
  const getOne = useCallback((id) => execute('GET', `${baseUrl}/${id}`), [execute, baseUrl]);
  const create = useCallback((data) => execute('POST', baseUrl, data), [execute, baseUrl]);
  const update = useCallback((id, data) => execute('PUT', `${baseUrl}/${id}`, data), [execute, baseUrl]);
  const remove = useCallback((id) => execute('DELETE', `${baseUrl}/${id}`), [execute, baseUrl]);

  return { getAll, getOne, create, update, remove, loading, error };
};

export default useApi;
