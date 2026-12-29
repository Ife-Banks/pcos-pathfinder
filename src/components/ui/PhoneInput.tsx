import { useState, useEffect, useMemo } from 'react';
import {
  parsePhoneNumberFromString,
  getExampleNumber,
  getCountries,
  getCountryCallingCode,
  AsYouType,
} from 'libphonenumber-js';
import type { CountryCode } from 'libphonenumber-js';
import { ChevronDown, Search } from 'lucide-react';

interface Country {
  name: string;
  code: string;
  iso: CountryCode;
  maxDigits: number;
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

const ALL_COUNTRIES: Country[] = getCountries()
  .map((iso) => {
    let name: string = iso;
    try {
      name = regionNames.of(iso) ?? iso;
    } catch {
      // fall back to iso code
    }
    // National-number length derived from the country's example number —
    // a safe cap for "as you type" formatting.
    let maxDigits = 15;
    try {
      const ex = getExampleNumber(iso, undefined);
      if (ex) maxDigits = ex.nationalNumber.length;
    } catch {
      // keep default
    }
    return { name, code: `+${getCountryCallingCode(iso)}`, iso, maxDigits };
  })
  .sort((a, b) => {
    if (a.iso === 'NG') return -1;
    if (b.iso === 'NG') return 1;
    return a.name.localeCompare(b.name);
  });

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

const PhoneInput = ({
  value,
  onChange,
  placeholder = '801 234 5678',
  error,
  disabled = false,
  className = ''
}: PhoneInputProps) => {
  const [selectedCountry, setSelectedCountry] = useState<Country>(ALL_COUNTRIES[0]);
  const [digits, setDigits] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!value) return;
    const parsed = parsePhoneNumberFromString(value);
    if (parsed) {
      const country = ALL_COUNTRIES.find((c) => c.iso === parsed.country);
      if (country) {
        setSelectedCountry(country);
        setDigits(parsed.nationalNumber.replace(/\D/g, ''));
        return;
      }
    }
    const byCode = ALL_COUNTRIES
      .slice()
      .sort((a, b) => b.code.length - a.code.length)
      .find((c) => value.startsWith(c.code));
    if (byCode) {
      setSelectedCountry(byCode);
      setDigits(value.slice(byCode.code.length).replace(/\D/g, ''));
    } else {
      setDigits(value.replace(/\D/g, ''));
    }
  }, [value]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    return ALL_COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.includes(q) || c.iso.toLowerCase() === q
    );
  }, [search]);

  const displayValue = useMemo(() => {
    if (!digits) return '';
    try {
      const formatter = new AsYouType(selectedCountry.iso);
      return formatter.input(digits);
    } catch {
      return digits;
    }
  }, [digits, selectedCountry.iso]);

  const emitValue = (country: Country, rawDigits: string) => {
    if (!rawDigits) {
      onChange('');
      return;
    }
    const fullNumber = country.code + rawDigits;
    const parsed = parsePhoneNumberFromString(fullNumber);
    if (parsed && parsed.isValid()) {
      onChange(parsed.format('E.164'));
    } else {
      onChange(fullNumber);
    }
  };

  const handleLocalNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, '');
    const truncated = raw.slice(0, selectedCountry.maxDigits);
    setDigits(truncated);
    emitValue(selectedCountry, truncated);
  };

  const handleCountrySelect = (country: Country) => {
    setSelectedCountry(country);
    setShowDropdown(false);
    setSearch('');
    emitValue(country, digits);
  };

  const getExample = () => {
    try {
      const example = getExampleNumber(selectedCountry.iso, undefined);
      if (example) {
        return example.formatNational();
      }
    } catch {
      return placeholder;
    }
    return placeholder;
  };

  return (
    <div className={className}>
      <div className="flex gap-2">
        <div className="relative w-44">
          <button
            type="button"
            onClick={() => !disabled && setShowDropdown(!showDropdown)}
            className={`flex items-center justify-between w-full px-3 py-2.5 border rounded-lg bg-white text-left text-sm transition-colors ${
              disabled
                ? 'bg-gray-100 cursor-not-allowed opacity-50'
                : 'hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500'
            } ${error ? 'border-red-500' : 'border-gray-300'}`}
            disabled={disabled}
          >
            <span className="font-medium truncate">
              {selectedCountry.name} <span className="text-gray-500">{selectedCountry.code}</span>
            </span>
            <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
          </button>

          {showDropdown && (
            <div className="absolute z-50 w-72 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
              <div className="p-2 border-b border-gray-100">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search country..."
                    className="w-full pl-8 pr-2 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-teal-500"
                    autoFocus
                  />
                </div>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {filteredCountries.length === 0 ? (
                  <p className="px-3 py-4 text-sm text-gray-400 text-center">No countries found</p>
                ) : (
                  filteredCountries.map((country) => (
                    <button
                      key={country.iso}
                      type="button"
                      onClick={() => handleCountrySelect(country)}
                      className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 ${
                        selectedCountry.iso === country.iso ? 'bg-teal-50 text-teal-700 font-medium' : 'text-gray-700'
                      }`}
                    >
                      {country.name} <span className="text-gray-500">{country.code}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <input
          type="tel"
          value={displayValue}
          onChange={handleLocalNumberChange}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
            const truncated = pasted.slice(0, selectedCountry.maxDigits);
            setDigits(truncated);
            emitValue(selectedCountry, truncated);
          }}
          placeholder={getExample()}
          disabled={disabled}
          maxLength={selectedCountry.maxDigits + 6}
          className={`flex-1 px-3 py-2.5 border rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 ${
            disabled ? 'bg-gray-100 cursor-not-allowed opacity-50' : 'bg-white'
          } ${error ? 'border-red-500' : 'border-gray-300'}`}
        />
      </div>

      {error && (
        <p className="text-xs text-red-500 mt-1">{error}</p>
      )}
    </div>
  );
};

export default PhoneInput;
