import { useState } from 'react'

// Стандартные разовые дозы для детей (по весу), справочно — не заменяет
// клиническое суждение, фельдшер сверяет по инструкции конкретного препарата.
export default function DosageCalculator() {
  const [weight, setWeight] = useState('')
  const w = Number(weight)
  const valid = weight !== '' && !Number.isNaN(w) && w > 0

  return (
    <div className="dosage-calc card">
      <h3>Калькулятор дозировки (жаропонижающее, по весу)</h3>
      <div className="field-row">
        <label htmlFor="child-weight">Вес ребёнка (кг)</label>
        <input
          id="child-weight"
          type="number"
          step="any"
          min="0"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder="напр. 12"
        />
      </div>

      {valid && (
        <div className="dosage-results">
          <div className="dosage-row">
            <span>Парацетамол (10–15 мг/кг)</span>
            <strong>{(w * 10).toFixed(0)}–{(w * 15).toFixed(0)} мг на приём</strong>
          </div>
          <div className="dosage-row">
            <span>Ибупрофен (5–10 мг/кг, детям от 6 мес)</span>
            <strong>{(w * 5).toFixed(0)}–{(w * 10).toFixed(0)} мг на приём</strong>
          </div>
          <p className="hint">Максимум 4 раза в сутки для парацетамола, 3 раза для ибупрофена. Сверяйте с инструкцией конкретной формы выпуска.</p>
        </div>
      )}
    </div>
  )
}
