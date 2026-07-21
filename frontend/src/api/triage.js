import apiClient from './client'

export async function getProtocols() {
  const { data } = await apiClient.get('/triage/protocols')
  return data
}

export async function getProtocolDetail(protocolId) {
  const { data } = await apiClient.get(`/triage/protocols/${protocolId}`)
  return data
}

export async function runAssessment({ protocolId, symptoms, vitals, patientId }) {
  const { data } = await apiClient.post('/triage/assess', {
    protocol_id: protocolId,
    symptoms,
    vitals,
    patient_id: patientId ?? null,
  })
  return data
}
