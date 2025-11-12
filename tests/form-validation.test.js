/**
 * Form Validation Tests
 * Simple test suite for form validators
 * 
 * Run with: node tests/form-validation.test.js
 */

// Mock validators (in production, import from forms.js)
const validators = {
  name: (value) => {
    if (!value || value.trim().length === 0) {
      return 'Name is required';
    }
    if (value.trim().length < 2) {
      return 'Name must be at least 2 characters';
    }
    return null;
  },
  
  email: (value) => {
    if (!value || value.trim().length === 0) {
      return 'Email is required';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address';
    }
    return null;
  },
  
  phone: (value) => {
    if (value && value.trim().length > 0) {
      const phoneRegex = /^[\d\s\-\+\(\)]+$/;
      if (!phoneRegex.test(value)) {
        return 'Please enter a valid phone number';
      }
      if (value.replace(/\D/g, '').length < 10) {
        return 'Phone number must be at least 10 digits';
      }
    }
    return null;
  },
  
  date: (value) => {
    if (!value || value.trim().length === 0) {
      return 'Date is required';
    }
    const selectedDate = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      return 'Please select a date today or in the future';
    }
    return null;
  },
};

// Test runner
class TestRunner {
  constructor() {
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
  }
  
  test(name, fn) {
    this.tests.push({ name, fn });
  }
  
  assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(`${message}\n  Expected: ${expected}\n  Actual: ${actual}`);
    }
  }
  
  assertNull(value, message) {
    if (value !== null) {
      throw new Error(`${message}\n  Expected: null\n  Actual: ${value}`);
    }
  }
  
  assertNotNull(value, message) {
    if (value === null) {
      throw new Error(`${message}\n  Expected: not null\n  Actual: null`);
    }
  }
  
  async run() {
    console.log('\n🧪 Running Form Validation Tests\n');
    
    for (const test of this.tests) {
      try {
        await test.fn();
        this.passed++;
        console.log(`✅ ${test.name}`);
      } catch (error) {
        this.failed++;
        console.log(`❌ ${test.name}`);
        console.log(`   ${error.message}\n`);
      }
    }
    
    console.log(`\n📊 Results: ${this.passed} passed, ${this.failed} failed\n`);
    
    if (this.failed > 0) {
      process.exit(1);
    }
  }
}

// Create test runner
const runner = new TestRunner();

// Name validation tests
runner.test('Name validator - empty string should fail', () => {
  const result = validators.name('');
  runner.assertNotNull(result, 'Empty name should return error');
});

runner.test('Name validator - single character should fail', () => {
  const result = validators.name('A');
  runner.assertNotNull(result, 'Single character name should return error');
});

runner.test('Name validator - valid name should pass', () => {
  const result = validators.name('John Doe');
  runner.assertNull(result, 'Valid name should return null');
});

runner.test('Name validator - whitespace only should fail', () => {
  const result = validators.name('   ');
  runner.assertNotNull(result, 'Whitespace-only name should return error');
});

// Email validation tests
runner.test('Email validator - empty string should fail', () => {
  const result = validators.email('');
  runner.assertNotNull(result, 'Empty email should return error');
});

runner.test('Email validator - invalid format should fail', () => {
  const result = validators.email('notanemail');
  runner.assertNotNull(result, 'Invalid email format should return error');
});

runner.test('Email validator - missing @ should fail', () => {
  const result = validators.email('test.com');
  runner.assertNotNull(result, 'Email without @ should return error');
});

runner.test('Email validator - missing domain should fail', () => {
  const result = validators.email('test@');
  runner.assertNotNull(result, 'Email without domain should return error');
});

runner.test('Email validator - valid email should pass', () => {
  const result = validators.email('test@example.com');
  runner.assertNull(result, 'Valid email should return null');
});

// Phone validation tests
runner.test('Phone validator - empty string should pass (optional field)', () => {
  const result = validators.phone('');
  runner.assertNull(result, 'Empty phone should return null (optional)');
});

runner.test('Phone validator - invalid characters should fail', () => {
  const result = validators.phone('abc123');
  runner.assertNotNull(result, 'Phone with letters should return error');
});

runner.test('Phone validator - too short should fail', () => {
  const result = validators.phone('123');
  runner.assertNotNull(result, 'Short phone number should return error');
});

runner.test('Phone validator - valid phone should pass', () => {
  const result = validators.phone('(555) 123-4567');
  runner.assertNull(result, 'Valid phone should return null');
});

runner.test('Phone validator - international format should pass', () => {
  const result = validators.phone('+1 555 123 4567');
  runner.assertNull(result, 'International phone format should return null');
});

// Date validation tests
runner.test('Date validator - empty string should fail', () => {
  const result = validators.date('');
  runner.assertNotNull(result, 'Empty date should return error');
});

runner.test('Date validator - past date should fail', () => {
  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 1);
  const dateString = pastDate.toISOString().split('T')[0];
  const result = validators.date(dateString);
  runner.assertNotNull(result, 'Past date should return error');
});

runner.test('Date validator - today should pass', () => {
  const today = new Date().toISOString().split('T')[0];
  const result = validators.date(today);
  runner.assertNull(result, 'Today should return null');
});

runner.test('Date validator - future date should pass', () => {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 7);
  const dateString = futureDate.toISOString().split('T')[0];
  const result = validators.date(dateString);
  runner.assertNull(result, 'Future date should return null');
});

// Run all tests
runner.run();
