import apiClient from './client'

export async function createEmergencyCall({ patientId, encounterId }) {
  const { data } = await apiClient.post('/emergency', {
    patient_id: patientId,
    encounter_id: encounterId ?? null,
  })
  return data
}

export async function getMyEmergencyCalls() {
  const { data } = await apiClient.get('/emergency/mine')
  return data
}

// Публичные — без авторизации, для дашборда больницы
export async function getHospitalCalls() {
  const { data } = await apiClient.get('/emergency/hospital')
  return data
}

export async function updateCallStatus(callId, status) {
  const { data } = await apiClient.patch(`/emergency/${callId}/status`, { status })
  return data
}
