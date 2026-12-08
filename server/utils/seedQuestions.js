// Run with:  npm run seed   (from the server folder, or from the project root)
// Wipes the Question collection and inserts the starter questions below.
// Expected outputs for the simple questions are COMPUTED here, so there are no typos.
require('dotenv').config();
const mongoose = require('mongoose');
const Question = require('../models/Question');

const tc = (input, expectedOutput, hidden = false) => ({ input, expectedOutput, hidden });

const fizzbuzz = (n) =>
  Array.from({ length: n }, (_, i) => {
    const k = i + 1;
    return k % 15 === 0 ? 'FizzBuzz' : k % 3 === 0 ? 'Fizz' : k % 5 === 0 ? 'Buzz' : String(k);
  }).join('\n');
const reverse = (s) => s.split('').reverse().join('');
const isPalindrome = (s) => {
  const c = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  return c === c.split('').reverse().join('') ? 'YES' : 'NO';
};

const questions = [
  {
    title: 'Sum of two numbers',
    difficulty: 'Easy',
    description:
      'Read two integers from one line and print their sum.\n\nInput format: one line with two integers separated by a space.\nOutput format: a single integer.',
    sampleInput: '3 4',
    sampleOutput: '7',
    testCases: [
      tc('3 4', '7'),
      tc('-5 10', '5'),
      tc('100 200', '300', true),
      tc('0 0', '0', true),
    ],
  },
  {
    title: 'Reverse a string',
    difficulty: 'Easy',
    description:
      'Read one line of text and print it reversed.\n\nInput format: one line of text.\nOutput format: the same text, reversed.',
    sampleInput: 'hello',
    sampleOutput: 'olleh',
    testCases: ['hello', 'Interview Room', 'a', 'racecar!'].map((s, i) => tc(s, reverse(s), i >= 2)),
  },
  {
    title: 'Palindrome check',
    difficulty: 'Easy',
    description:
      'Read one line of text. Ignoring case, spaces and punctuation (only letters and digits count), print YES if it reads the same backwards, otherwise print NO.\n\nInput format: one line of text.\nOutput format: YES or NO.',
    sampleInput: 'A man a plan a canal Panama',
    sampleOutput: 'YES',
    testCases: ['A man a plan a canal Panama', 'hello', 'No lemon, no melon', 'abca', 'x'].map((s, i) =>
      tc(s, isPalindrome(s), i >= 2)
    ),
  },
  {
    title: 'FizzBuzz',
    difficulty: 'Easy',
    description:
      'Read an integer N. Print the numbers from 1 to N, one per line. For multiples of 3 print Fizz, for multiples of 5 print Buzz, and for multiples of both print FizzBuzz.\n\nInput format: a single integer N.\nOutput format: N lines.',
    sampleInput: '5',
    sampleOutput: '1\n2\nFizz\n4\nBuzz',
    testCases: [5, 15, 1, 30].map((n, i) => tc(String(n), fizzbuzz(n), i >= 2)),
  },
  {
    title: 'Valid brackets',
    difficulty: 'Medium',
    description:
      'Read a string made only of the characters ( ) [ ] { }. Print YES if every bracket is closed by the correct type in the correct order, otherwise print NO.\n\nInput format: one line containing the brackets.\nOutput format: YES or NO.',
    sampleInput: '([{}])',
    sampleOutput: 'YES',
    testCases: [
      tc('()[]{}', 'YES'),
      tc('(]', 'NO'),
      tc('([{}])', 'YES', true),
      tc('(((', 'NO', true),
      tc('{[}]', 'NO', true),
    ],
  },
  {
    title: 'Two sum',
    difficulty: 'Medium',
    description:
      'Given N numbers and a target, find the two different positions whose values add up to the target. Exactly one such pair exists.\n\nInput format:\nLine 1: N\nLine 2: N integers separated by spaces\nLine 3: the target\n\nOutput format: the two 0-based positions, smaller first, separated by a space.',
    sampleInput: '4\n2 7 11 15\n9',
    sampleOutput: '0 1',
    testCases: [
      tc('4\n2 7 11 15\n9', '0 1'),
      tc('3\n3 2 4\n6', '1 2'),
      tc('2\n3 3\n6', '0 1', true),
      tc('5\n1 5 3 8 2\n10', '3 4', true),
      tc('4\n-1 -2 -3 -4\n-6', '1 3', true),
    ],
  },
];

(async () => {
  try {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing in server/.env');
    await mongoose.connect(process.env.MONGO_URI);
    await Question.deleteMany({});
    const created = await Question.insertMany(questions);
    console.log(`Seeded ${created.length} questions:`);
    created.forEach((q) => console.log(` - ${q.title} (${q.testCases.length} tests)`));
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
