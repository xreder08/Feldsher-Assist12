import apiClient from './client'

export async function createChronic({ patientId, conditionName, notes, nextCheckupAt }) {
  const { data } = await apiClient.post('/chronic', {
    patient_id: patientId,
    condition_name: conditionName,
    notes: notes ?? null,
    next_checkup_at: nextCheckupAt,
  })
  return data
}

export async function listChronic() {
  const { data } = await apiClient.get('/chronic')
  return data
}

export async function markChecked(id, nextCheckupAt) {
  const { data } = await apiClient.patch(`/chronic/${id}/checked`, { next_checkup_at: nextCheckupAt })
  return data
}

export async function deleteChronic(id) {
  await apiClient.delete(`/chronic/${id}`)
}
