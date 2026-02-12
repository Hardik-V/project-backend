```javascript
let data = {
  users: [
    {
      nameFirst: 'John',
      nameSecond: 'Smith',
      userId: 0, // in sequential (index) order
      email: 'johnsmith@gmail.com',
      password: 'hello123',
      numSuccessfulLogins: 3,
      numFailedPasswordsSinceLastLogin: 1,
      passwordHistory: []
    }
  ],

  quizzes: [
    {
      name: 'My Quiz',
      description: 'This is my quiz',
      quizId: 0, // in sequential (index) order
      owner: 567890, // userId of owner
      timeCreated: 1683125870,
      timeLastEdited: 1683125871,
      participants: [2, 3, 4] // List of id
    }
  ],
}
```

Short description: \
After the completion of a quiz, each `player` within the `participants` list are removed from `participants`.
