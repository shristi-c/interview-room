// Starter code shown when a language is selected.
// Every template reads from stdin, so it works with Run + Submit.
module.exports = {
  python: `# Read input with input(), print the answer with print()
line = input()
print(line)
`,

  javascript: `// Read all of stdin, then print the answer with console.log()
const lines = require('fs').readFileSync(0, 'utf8').split('\\n');
console.log(lines[0]);
`,

  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string line;
    getline(cin, line);
    cout << line << endl;
    return 0;
}
`,

  c: `#include <stdio.h>

int main() {
    char line[1000];
    fgets(line, sizeof(line), stdin);
    printf("%s", line);
    return 0;
}
`,

  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String line = sc.nextLine();
        System.out.println(line);
    }
}
`,
};
